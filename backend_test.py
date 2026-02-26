#!/usr/bin/env python3

import requests
import json
import time
from datetime import datetime, timezone
from typing import Dict, Any, Optional

# Backend URL from frontend .env
BASE_URL = "https://analysis-portal-2.preview.emergentagent.com/api"

class AuditAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.token = None
        self.user_id = None
        self.session = requests.Session()
    
    def register_and_login(self) -> bool:
        """Register a new user and get authentication token"""
        # Use realistic test data
        register_data = {
            "email": "alice.smith@resume-platform.com",
            "password": "SecurePass123!",
            "name": "Alice Smith"
        }
        
        try:
            # Try to register
            response = self.session.post(f"{self.base_url}/auth/register", json=register_data)
            
            if response.status_code == 400 and "Email already registered" in response.text:
                # User exists, try to login
                login_data = {
                    "email": register_data["email"],
                    "password": register_data["password"]
                }
                response = self.session.post(f"{self.base_url}/auth/login", json=login_data)
            
            if response.status_code == 200:
                data = response.json()
                self.token = data["token"]
                self.user_id = data["user"]["id"]
                
                # Set authorization header for all future requests
                self.session.headers.update({"Authorization": f"Bearer {self.token}"})
                print(f"✅ Authentication successful - User ID: {self.user_id}")
                return True
            else:
                print(f"❌ Authentication failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Authentication error: {str(e)}")
            return False
    
    def test_audit_activity_log_basic(self) -> Dict[str, Any]:
        """Test basic audit activity log endpoint without filters"""
        try:
            response = self.session.get(f"{self.base_url}/audit/activity-log")
            
            result = {
                "endpoint": "GET /api/audit/activity-log",
                "status_code": response.status_code,
                "success": response.status_code == 200,
                "error": None,
                "response_data": None
            }
            
            if response.status_code == 200:
                data = response.json()
                result["response_data"] = data
                
                # Validate response structure
                required_fields = ["events", "total", "page", "limit", "total_pages"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    result["success"] = False
                    result["error"] = f"Missing required fields: {missing_fields}"
                else:
                    print(f"✅ Basic activity log test passed - Total events: {data['total']}, Page: {data['page']}")
            else:
                result["error"] = f"HTTP {response.status_code}: {response.text}"
                print(f"❌ Basic activity log test failed: {result['error']}")
            
            return result
            
        except Exception as e:
            print(f"❌ Basic activity log test error: {str(e)}")
            return {
                "endpoint": "GET /api/audit/activity-log",
                "status_code": None,
                "success": False,
                "error": str(e),
                "response_data": None
            }
    
    def test_audit_activity_log_with_filters(self) -> Dict[str, Any]:
        """Test audit activity log with event_type filter"""
        try:
            params = {
                "event_type": "resume_uploaded",
                "page": 1,
                "limit": 5
            }
            
            response = self.session.get(f"{self.base_url}/audit/activity-log", params=params)
            
            result = {
                "endpoint": "GET /api/audit/activity-log?event_type=resume_uploaded&page=1&limit=5",
                "status_code": response.status_code,
                "success": response.status_code == 200,
                "error": None,
                "response_data": None
            }
            
            if response.status_code == 200:
                data = response.json()
                result["response_data"] = data
                
                # Validate pagination parameters
                if data.get("page") != 1 or data.get("limit") != 5:
                    result["success"] = False
                    result["error"] = f"Pagination mismatch - Expected page=1, limit=5, got page={data.get('page')}, limit={data.get('limit')}"
                else:
                    print(f"✅ Filtered activity log test passed - Events: {len(data.get('events', []))}, Total: {data.get('total', 0)}")
            else:
                result["error"] = f"HTTP {response.status_code}: {response.text}"
                print(f"❌ Filtered activity log test failed: {result['error']}")
            
            return result
            
        except Exception as e:
            print(f"❌ Filtered activity log test error: {str(e)}")
            return {
                "endpoint": "GET /api/audit/activity-log with filters",
                "status_code": None,
                "success": False,
                "error": str(e),
                "response_data": None
            }
    
    def test_audit_activity_log_pagination(self) -> Dict[str, Any]:
        """Test audit activity log pagination"""
        try:
            params = {
                "page": 1,
                "limit": 10
            }
            
            response = self.session.get(f"{self.base_url}/audit/activity-log", params=params)
            
            result = {
                "endpoint": "GET /api/audit/activity-log?page=1&limit=10",
                "status_code": response.status_code,
                "success": response.status_code == 200,
                "error": None,
                "response_data": None
            }
            
            if response.status_code == 200:
                data = response.json()
                result["response_data"] = data
                
                # Validate pagination structure
                total_pages = data.get("total_pages", 0)
                total = data.get("total", 0)
                events_count = len(data.get("events", []))
                
                expected_total_pages = max(1, (total + 10 - 1) // 10) if total > 0 else 1
                
                if total_pages != expected_total_pages:
                    result["success"] = False
                    result["error"] = f"Total pages calculation incorrect - Expected: {expected_total_pages}, Got: {total_pages}"
                else:
                    print(f"✅ Pagination test passed - Total: {total}, Pages: {total_pages}, Events on page: {events_count}")
            else:
                result["error"] = f"HTTP {response.status_code}: {response.text}"
                print(f"❌ Pagination test failed: {result['error']}")
            
            return result
            
        except Exception as e:
            print(f"❌ Pagination test error: {str(e)}")
            return {
                "endpoint": "GET /api/audit/activity-log pagination",
                "status_code": None,
                "success": False,
                "error": str(e),
                "response_data": None
            }
    
    def test_audit_summary(self) -> Dict[str, Any]:
        """Test audit summary endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/audit/summary")
            
            result = {
                "endpoint": "GET /api/audit/summary",
                "status_code": response.status_code,
                "success": response.status_code == 200,
                "error": None,
                "response_data": None
            }
            
            if response.status_code == 200:
                data = response.json()
                result["response_data"] = data
                
                # Validate response structure
                required_fields = ["total_events", "event_counts", "daily_activity", "recent_events", "summary"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    result["success"] = False
                    result["error"] = f"Missing required fields: {missing_fields}"
                else:
                    # Validate summary structure
                    summary = data.get("summary", {})
                    expected_summary_keys = ["resumes_uploaded", "resumes_analyzed", "jobs_matched", "versions_created", "resumes_compared", "logins"]
                    missing_summary_keys = [key for key in expected_summary_keys if key not in summary]
                    
                    if missing_summary_keys:
                        result["success"] = False
                        result["error"] = f"Missing summary keys: {missing_summary_keys}"
                    else:
                        print(f"✅ Audit summary test passed - Total events: {data['total_events']}")
                        print(f"   Summary: {summary}")
            else:
                result["error"] = f"HTTP {response.status_code}: {response.text}"
                print(f"❌ Audit summary test failed: {result['error']}")
            
            return result
            
        except Exception as e:
            print(f"❌ Audit summary test error: {str(e)}")
            return {
                "endpoint": "GET /api/audit/summary",
                "status_code": None,
                "success": False,
                "error": str(e),
                "response_data": None
            }
    
    def test_unauthenticated_access(self) -> Dict[str, Any]:
        """Test that endpoints require authentication"""
        try:
            # Create session without auth token
            unauth_session = requests.Session()
            
            endpoints = [
                "/audit/activity-log",
                "/audit/summary"
            ]
            
            results = []
            
            for endpoint in endpoints:
                response = unauth_session.get(f"{self.base_url}{endpoint}")
                
                result = {
                    "endpoint": f"GET /api{endpoint} (unauthenticated)",
                    "status_code": response.status_code,
                    "success": response.status_code in [401, 403],  # Should be unauthorized
                    "error": None if response.status_code in [401, 403] else f"Expected 401/403, got {response.status_code}",
                    "response_data": None
                }
                
                if result["success"]:
                    print(f"✅ Authentication required test passed for {endpoint}")
                else:
                    print(f"❌ Authentication required test failed for {endpoint}: {result['error']}")
                
                results.append(result)
            
            # Return combined result
            all_success = all(r["success"] for r in results)
            return {
                "endpoint": "Authentication required tests",
                "status_code": None,
                "success": all_success,
                "error": None if all_success else "Some endpoints don't properly require authentication",
                "response_data": results
            }
            
        except Exception as e:
            print(f"❌ Authentication test error: {str(e)}")
            return {
                "endpoint": "Authentication required tests",
                "status_code": None,
                "success": False,
                "error": str(e),
                "response_data": None
            }
    
    def run_all_tests(self) -> Dict[str, Any]:
        """Run all audit API tests"""
        print("🚀 Starting Audit Trail Backend API Tests...")
        print("=" * 60)
        
        # First authenticate
        if not self.register_and_login():
            return {
                "success": False,
                "error": "Authentication failed",
                "test_results": []
            }
        
        # Run all tests
        tests = [
            ("Authentication Required", self.test_unauthenticated_access),
            ("Basic Activity Log", self.test_audit_activity_log_basic),
            ("Filtered Activity Log", self.test_audit_activity_log_with_filters),
            ("Activity Log Pagination", self.test_audit_activity_log_pagination),
            ("Audit Summary", self.test_audit_summary),
        ]
        
        results = []
        passed = 0
        
        for test_name, test_func in tests:
            print(f"\n📋 Running: {test_name}")
            print("-" * 40)
            
            result = test_func()
            result["test_name"] = test_name
            results.append(result)
            
            if result["success"]:
                passed += 1
        
        print(f"\n" + "=" * 60)
        print(f"🎯 TEST SUMMARY: {passed}/{len(tests)} tests passed")
        
        return {
            "success": passed == len(tests),
            "passed": passed,
            "total": len(tests),
            "test_results": results
        }

def main():
    """Main function to run audit API tests"""
    tester = AuditAPITester()
    results = tester.run_all_tests()
    
    if results["success"]:
        print("🎉 All audit API tests passed!")
        exit(0)
    else:
        print("❌ Some audit API tests failed!")
        
        # Print detailed failure information
        for result in results.get("test_results", []):
            if not result["success"]:
                print(f"\n❌ {result['test_name']} FAILED:")
                print(f"   Endpoint: {result['endpoint']}")
                print(f"   Error: {result['error']}")
                if result["status_code"]:
                    print(f"   Status Code: {result['status_code']}")
        
        exit(1)

if __name__ == "__main__":
    main()