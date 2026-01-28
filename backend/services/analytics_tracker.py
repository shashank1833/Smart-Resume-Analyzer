"""
Analytics Tracking Service
Tracks user actions and feature usage for product insights
"""

import logging
from datetime import datetime, timezone, timedelta
from typing import Dict, Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
import uuid

logger = logging.getLogger(__name__)


class AnalyticsTracker:
    """
    Tracks user actions and calculates analytics metrics.
    Events tracked:
    - resume_uploaded
    - job_matched
    - resume_compared
    - version_created
    - user_returned_7d
    """
    
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.collection_name = 'analytics_events'
    
    async def track_event(
        self,
        event_type: str,
        user_id: str,
        metadata: Optional[Dict] = None
    ):
        """Track an analytics event"""
        try:
            event = {
                'id': str(uuid.uuid4()),
                'event_type': event_type,
                'user_id': user_id,
                'timestamp': datetime.now(timezone.utc).isoformat(),
                'metadata': metadata or {}
            }
            
            await self.db[self.collection_name].insert_one(event)
            logger.info(f"Tracked event: {event_type} for user {user_id}")
            
        except Exception as e:
            logger.error(f"Failed to track event {event_type}: {str(e)}")
    
    async def track_resume_uploaded(self, user_id: str, resume_id: str, filename: str):
        """Track resume upload event"""
        await self.track_event(
            'resume_uploaded',
            user_id,
            {'resume_id': resume_id, 'filename': filename}
        )
    
    async def track_job_matched(self, user_id: str, resume_id: str, job_id: str, job_title: str):
        """Track job matching event"""
        await self.track_event(
            'job_matched',
            user_id,
            {'resume_id': resume_id, 'job_id': job_id, 'job_title': job_title}
        )
    
    async def track_resume_compared(self, user_id: str, version1_id: str, version2_id: str):
        """Track resume comparison event"""
        await self.track_event(
            'resume_compared',
            user_id,
            {'version1_id': version1_id, 'version2_id': version2_id}
        )
    
    async def track_version_created(self, user_id: str, resume_id: str, version_number: int):
        """Track version creation event"""
        await self.track_event(
            'version_created',
            user_id,
            {'resume_id': resume_id, 'version_number': version_number}
        )
    
    async def track_user_login(self, user_id: str):
        """Track user login for retention analysis"""
        await self.track_event('user_login', user_id)
    
    async def get_user_stats(self, user_id: str) -> Dict:
        """Get analytics stats for a specific user"""
        try:
            # Count events by type
            pipeline = [
                {'$match': {'user_id': user_id}},
                {'$group': {'_id': '$event_type', 'count': {'$sum': 1}}}
            ]
            
            cursor = self.db[self.collection_name].aggregate(pipeline)
            results = await cursor.to_list(length=100)
            
            stats = {}
            for item in results:
                stats[item['_id']] = item['count']
            
            return {
                'resumes_uploaded': stats.get('resume_uploaded', 0),
                'jobs_matched': stats.get('job_matched', 0),
                'resumes_compared': stats.get('resume_compared', 0),
                'versions_created': stats.get('version_created', 0),
                'total_logins': stats.get('user_login', 0)
            }
            
        except Exception as e:
            logger.error(f"Failed to get user stats: {str(e)}")
            return {}
    
    async def get_retention_stats(self) -> Dict:
        """Get 7-day retention statistics"""
        try:
            seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
            
            # Users who logged in within 7 days
            pipeline = [
                {
                    '$match': {
                        'event_type': 'user_login',
                        'timestamp': {'$gte': seven_days_ago.isoformat()}
                    }
                },
                {'$group': {'_id': '$user_id'}},
                {'$count': 'returned_users'}
            ]
            
            cursor = self.db[self.collection_name].aggregate(pipeline)
            results = await cursor.to_list(length=1)
            
            returned = results[0]['returned_users'] if results else 0
            
            # Total unique users
            total_pipeline = [
                {'$group': {'_id': '$user_id'}},
                {'$count': 'total_users'}
            ]
            
            total_cursor = self.db[self.collection_name].aggregate(total_pipeline)
            total_results = await total_cursor.to_list(length=1)
            
            total = total_results[0]['total_users'] if total_results else 1
            
            return {
                'returned_users_7d': returned,
                'total_users': total,
                'retention_rate': round((returned / total) * 100, 1) if total > 0 else 0
            }
            
        except Exception as e:
            logger.error(f"Failed to get retention stats: {str(e)}")
            return {}
    
    async def get_feature_usage(self, days: int = 30) -> Dict:
        """Get feature usage statistics"""
        try:
            start_date = datetime.now(timezone.utc) - timedelta(days=days)
            
            pipeline = [
                {'$match': {'timestamp': {'$gte': start_date.isoformat()}}},
                {'$group': {'_id': '$event_type', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}}
            ]
            
            cursor = self.db[self.collection_name].aggregate(pipeline)
            results = await cursor.to_list(length=100)
            
            return {
                'period_days': days,
                'features': [{'feature': r['_id'], 'usage_count': r['count']} for r in results]
            }
            
        except Exception as e:
            logger.error(f"Failed to get feature usage: {str(e)}")
            return {}


# Factory function to create tracker with database
def create_analytics_tracker(db: AsyncIOMotorDatabase) -> AnalyticsTracker:
    return AnalyticsTracker(db)
