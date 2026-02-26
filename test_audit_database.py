#!/usr/bin/env python3

import requests
import json
import pymongo
import os
from datetime import datetime, timezone
from dotenv import load_dotenv

# Load environment
load_dotenv('/app/backend/.env')

# Get MongoDB connection
mongo_url = os.environ['MONGO_URL']
db_name = os.environ['DB_NAME']

def check_database_directly():
    """Check the analytics_events collection directly"""
    try:
        client = pymongo.MongoClient(mongo_url)
        db = client[db_name]
        
        print("🔍 Checking MongoDB analytics_events collection...")
        
        # Count total events
        total_events = db.analytics_events.count_documents({})
        print(f"Total events in collection: {total_events}")
        
        # Get some sample events
        events = list(db.analytics_events.find().limit(5))
        print(f"Sample events: {len(events)}")
        
        for event in events:
            print(f"  - {event.get('event_type')} by {event.get('user_id')} at {event.get('timestamp')}")
        
        # Get event types
        pipeline = [
            {"$group": {"_id": "$event_type", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}}
        ]
        
        event_types = list(db.analytics_events.aggregate(pipeline))
        print(f"Event types: {event_types}")
        
        client.close()
        return total_events > 0
        
    except Exception as e:
        print(f"❌ Database check error: {str(e)}")
        return False

def manually_insert_test_event():
    """Manually insert a test event to verify audit endpoints work"""
    try:
        client = pymongo.MongoClient(mongo_url)
        db = client[db_name]
        
        # Insert a test event
        test_event = {
            "id": "test-event-123",
            "event_type": "resume_uploaded", 
            "user_id": "ba882924-21d5-495f-bef6-44f7f1b4440a",  # Our test user
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "metadata": {"resume_id": "test-123", "filename": "test_resume.pdf"}
        }
        
        db.analytics_events.insert_one(test_event)
        print("✅ Test event inserted successfully")
        
        client.close()
        return True
        
    except Exception as e:
        print(f"❌ Failed to insert test event: {str(e)}")
        return False

def test_audit_endpoints_with_data():
    """Test audit endpoints after inserting test data"""
    BASE_URL = "https://analysis-portal-2.preview.emergentagent.com/api"
    
    # Get auth token
    login_data = {
        "email": "alice.smith@resume-platform.com",
        "password": "SecurePass123!"
    }
    
    session = requests.Session()
    response = session.post(f"{BASE_URL}/auth/login", json=login_data)
    
    if response.status_code != 200:
        print(f"❌ Authentication failed: {response.status_code}")
        return False
    
    token = response.json()["token"]
    session.headers.update({"Authorization": f"Bearer {token}"})
    
    print("\n🧪 Testing audit endpoints with data...")
    
    # Test activity log
    response = session.get(f"{BASE_URL}/audit/activity-log")
    if response.status_code == 200:
        data = response.json()
        print(f"✅ Activity log: {data['total']} events, {len(data['events'])} returned")
        if data['events']:
            print(f"   First event: {data['events'][0].get('event_type')} at {data['events'][0].get('timestamp')}")
    else:
        print(f"❌ Activity log failed: {response.status_code}")
        return False
    
    # Test summary
    response = session.get(f"{BASE_URL}/audit/summary")
    if response.status_code == 200:
        data = response.json()
        print(f"✅ Audit summary: {data['total_events']} total events")
        print(f"   Summary: {data['summary']}")
        print(f"   Event counts: {data['event_counts']}")
    else:
        print(f"❌ Audit summary failed: {response.status_code}")
        return False
    
    return True

def main():
    print("🚀 Testing Audit Trail Database Integration...")
    print("=" * 60)
    
    # Check current database state
    has_data = check_database_directly()
    
    if not has_data:
        print("\n📝 No analytics events found. Inserting test event...")
        if not manually_insert_test_event():
            print("❌ Failed to insert test event")
            return False
    
    # Test the endpoints
    if test_audit_endpoints_with_data():
        print("\n🎉 Audit endpoints working correctly with data!")
        return True
    else:
        print("\n❌ Audit endpoints failed")
        return False

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)