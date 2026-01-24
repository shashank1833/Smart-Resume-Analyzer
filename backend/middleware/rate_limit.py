from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
import redis.asyncio as redis
import os
import time
import logging

logger = logging.getLogger(__name__)

class RateLimitMiddleware(BaseHTTPMiddleware):
    """Redis-based rate limiting middleware"""
    
    def __init__(self, app: ASGIApp, redis_url: str = None):
        super().__init__(app)
        self.redis_url = redis_url or os.getenv('REDIS_URL', 'redis://localhost:6379/0')
        self.redis_client = None
        self.fallback_mode = False
        
        # Rate limit configuration
        self.limits = {
            '/api/auth/register': {'requests': 5, 'window': 3600},  # 5 per hour
            '/api/auth/login': {'requests': 10, 'window': 600},     # 10 per 10 minutes
            '/api/resumes/upload': {'requests': 20, 'window': 3600},  # 20 per hour
            '/api/resumes/*/analyze': {'requests': 50, 'window': 3600},  # 50 per hour
            '/api/jobs/match': {'requests': 100, 'window': 3600},   # 100 per hour
            'default': {'requests': 1000, 'window': 3600}           # 1000 per hour default
        }
    
    async def get_redis_client(self):
        """Get or create Redis client"""
        if self.redis_client is None:
            try:
                self.redis_client = redis.from_url(
                    self.redis_url,
                    encoding="utf-8",
                    decode_responses=True,
                    socket_connect_timeout=2
                )
                # Test connection
                await self.redis_client.ping()
                self.fallback_mode = False
                logger.info("Redis connection established for rate limiting")
            except Exception as e:
                logger.warning(f"Redis connection failed: {e}. Rate limiting disabled.")
                self.fallback_mode = True
                self.redis_client = None
        
        return self.redis_client
    
    def get_rate_limit_config(self, path: str) -> dict:
        """Get rate limit configuration for path"""
        # Check for exact match
        if path in self.limits:
            return self.limits[path]
        
        # Check for pattern match
        for pattern, config in self.limits.items():
            if '*' in pattern:
                pattern_prefix = pattern.split('*')[0]
                if path.startswith(pattern_prefix):
                    return config
        
        return self.limits['default']
    
    async def check_rate_limit(self, client_id: str, path: str) -> bool:
        """Check if request is within rate limit"""
        if self.fallback_mode:
            return True  # Allow all requests if Redis is unavailable
        
        client = await self.get_redis_client()
        if not client:
            return True
        
        config = self.get_rate_limit_config(path)
        key = f"rate_limit:{client_id}:{path}"
        
        try:
            # Increment counter
            count = await client.incr(key)
            
            # Set expiry on first request
            if count == 1:
                await client.expire(key, config['window'])
            
            # Check limit
            if count > config['requests']:
                ttl = await client.ttl(key)
                logger.warning(f"Rate limit exceeded for {client_id} on {path}. TTL: {ttl}s")
                return False
            
            return True
            
        except Exception as e:
            logger.error(f"Rate limit check failed: {e}")
            return True  # Fail open
    
    async def dispatch(self, request: Request, call_next):
        # Skip rate limiting for health checks and metrics
        if request.url.path in ['/health', '/metrics']:
            return await call_next(request)
        
        # Get client identifier (IP or user ID from token)
        client_id = request.client.host if request.client else "unknown"
        
        # Try to get user ID from authorization header
        auth_header = request.headers.get("authorization")
        if auth_header:
            # Extract user info from token if needed
            # For now, use IP + token hash as identifier
            import hashlib
            token_hash = hashlib.md5(auth_header.encode()).hexdigest()[:8]
            client_id = f"{client_id}:{token_hash}"
        
        # Check rate limit
        allowed = await self.check_rate_limit(client_id, request.url.path)
        
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "error": "Rate limit exceeded",
                    "message": "Too many requests. Please try again later.",
                    "retry_after": self.get_rate_limit_config(request.url.path)['window']
                }
            )
        
        response = await call_next(request)
        return response
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Cleanup Redis connection"""
        if self.redis_client:
            await self.redis_client.close()
