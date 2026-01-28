"""
Caching Service
Provides caching for expensive operations like resume parsing and job matching
Uses in-memory caching with optional Redis backend
"""

import logging
import hashlib
import json
from typing import Dict, Optional, Any
from datetime import datetime, timedelta
from functools import wraps
import asyncio

logger = logging.getLogger(__name__)


class CacheEntry:
    """Represents a cached item with expiration"""
    def __init__(self, value: Any, expires_at: datetime):
        self.value = value
        self.expires_at = expires_at
    
    def is_expired(self) -> bool:
        return datetime.utcnow() > self.expires_at


class InMemoryCache:
    """Simple in-memory cache implementation"""
    
    def __init__(self, default_ttl_seconds: int = 3600):
        self._cache: Dict[str, CacheEntry] = {}
        self._default_ttl = default_ttl_seconds
        self._lock = asyncio.Lock()
    
    async def get(self, key: str) -> Optional[Any]:
        """Get value from cache"""
        async with self._lock:
            entry = self._cache.get(key)
            if entry is None:
                return None
            if entry.is_expired():
                del self._cache[key]
                return None
            return entry.value
    
    async def set(self, key: str, value: Any, ttl_seconds: Optional[int] = None) -> None:
        """Set value in cache"""
        ttl = ttl_seconds or self._default_ttl
        expires_at = datetime.utcnow() + timedelta(seconds=ttl)
        
        async with self._lock:
            self._cache[key] = CacheEntry(value, expires_at)
    
    async def delete(self, key: str) -> None:
        """Delete value from cache"""
        async with self._lock:
            if key in self._cache:
                del self._cache[key]
    
    async def clear(self) -> None:
        """Clear all cache entries"""
        async with self._lock:
            self._cache.clear()
    
    async def cleanup_expired(self) -> int:
        """Remove expired entries and return count"""
        async with self._lock:
            expired_keys = [
                k for k, v in self._cache.items() if v.is_expired()
            ]
            for key in expired_keys:
                del self._cache[key]
            return len(expired_keys)


class CacheService:
    """
    High-level caching service for application use.
    Provides specialized caching for:
    - Parsed resume content
    - Job embeddings/analysis
    - Resume-job similarity results
    """
    
    def __init__(self, redis_url: Optional[str] = None):
        self.redis_url = redis_url
        self.use_redis = False  # Default to in-memory
        self._memory_cache = InMemoryCache()
        
        # Cache TTLs (in seconds)
        self.ttl_resume_parsed = 86400  # 24 hours
        self.ttl_job_analysis = 3600    # 1 hour
        self.ttl_similarity = 1800      # 30 minutes
        
        # Try to initialize Redis if URL provided
        if redis_url:
            self._try_init_redis(redis_url)
    
    def _try_init_redis(self, redis_url: str):
        """Attempt to initialize Redis connection"""
        try:
            import redis.asyncio as redis
            self._redis = redis.from_url(redis_url)
            self.use_redis = True
            logger.info("Cache service initialized with Redis backend")
        except Exception as e:
            logger.warning(f"Redis not available, using in-memory cache: {str(e)}")
            self.use_redis = False
    
    def _generate_key(self, prefix: str, *args) -> str:
        """Generate a cache key from prefix and arguments"""
        data = ':'.join(str(arg) for arg in args)
        hash_val = hashlib.md5(data.encode()).hexdigest()[:12]
        return f"resume_app:{prefix}:{hash_val}"
    
    async def get_cached_resume_parse(self, resume_id: str) -> Optional[Dict]:
        """Get cached parsed resume content"""
        key = self._generate_key('resume_parse', resume_id)
        return await self._get(key)
    
    async def set_cached_resume_parse(self, resume_id: str, parsed_data: Dict) -> None:
        """Cache parsed resume content"""
        key = self._generate_key('resume_parse', resume_id)
        await self._set(key, parsed_data, self.ttl_resume_parsed)
    
    async def get_cached_job_analysis(self, job_id: str) -> Optional[Dict]:
        """Get cached job analysis/embedding"""
        key = self._generate_key('job_analysis', job_id)
        return await self._get(key)
    
    async def set_cached_job_analysis(self, job_id: str, analysis: Dict) -> None:
        """Cache job analysis"""
        key = self._generate_key('job_analysis', job_id)
        await self._set(key, analysis, self.ttl_job_analysis)
    
    async def get_cached_similarity(self, resume_id: str, job_id: str) -> Optional[Dict]:
        """Get cached resume-job similarity result"""
        key = self._generate_key('similarity', resume_id, job_id)
        return await self._get(key)
    
    async def set_cached_similarity(self, resume_id: str, job_id: str, similarity: Dict) -> None:
        """Cache resume-job similarity result"""
        key = self._generate_key('similarity', resume_id, job_id)
        await self._set(key, similarity, self.ttl_similarity)
    
    async def invalidate_resume_cache(self, resume_id: str) -> None:
        """Invalidate all cache entries related to a resume"""
        key = self._generate_key('resume_parse', resume_id)
        await self._delete(key)
        # Note: In a production system, you'd also invalidate all similarity entries
    
    async def _get(self, key: str) -> Optional[Any]:
        """Get from cache (Redis or memory)"""
        if self.use_redis:
            try:
                data = await self._redis.get(key)
                if data:
                    return json.loads(data)
                return None
            except Exception as e:
                logger.error(f"Redis get error: {str(e)}")
                # Fallback to memory cache
                return await self._memory_cache.get(key)
        else:
            return await self._memory_cache.get(key)
    
    async def _set(self, key: str, value: Any, ttl: int) -> None:
        """Set in cache (Redis or memory)"""
        if self.use_redis:
            try:
                await self._redis.setex(key, ttl, json.dumps(value))
            except Exception as e:
                logger.error(f"Redis set error: {str(e)}")
                # Fallback to memory cache
                await self._memory_cache.set(key, value, ttl)
        else:
            await self._memory_cache.set(key, value, ttl)
    
    async def _delete(self, key: str) -> None:
        """Delete from cache (Redis or memory)"""
        if self.use_redis:
            try:
                await self._redis.delete(key)
            except Exception as e:
                logger.error(f"Redis delete error: {str(e)}")
        await self._memory_cache.delete(key)
    
    async def get_cache_stats(self) -> Dict:
        """Get cache statistics"""
        if self.use_redis:
            try:
                info = await self._redis.info('memory')
                return {
                    'backend': 'redis',
                    'used_memory': info.get('used_memory_human', 'unknown')
                }
            except Exception:
                pass
        
        return {
            'backend': 'memory',
            'entries': len(self._memory_cache._cache)
        }


# Singleton instance
cache_service = CacheService()
