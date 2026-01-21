#!/usr/bin/env python3

import requests
import sys
import json
import time
from datetime import datetime
from pathlib import Path

class ResumeAITester:
    def __init__(self, base_url="https://resumeai-scanner.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)
        
        if files:
            # Remove Content-Type for file uploads
            test_headers.pop('Content-Type', None)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, data=data, headers=test_headers, timeout=30)
                else:
                    response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json().get('detail', '')
                    if error_detail:
                        error_msg += f" - {error_detail}"
                except:
                    pass
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        timestamp = int(time.time())
        test_data = {
            "email": f"test_user_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test User {timestamp}"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            self.test_email = test_data['email']
            self.test_password = test_data['password']
            return True
        return False

    def test_user_login(self):
        """Test user login with registered credentials"""
        if not hasattr(self, 'test_email'):
            self.log_test("User Login", False, "No registered user to test login")
            return False
            
        login_data = {
            "email": self.test_email,
            "password": self.test_password
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_resume_upload(self):
        """Test resume upload with a sample PDF"""
        # Create a simple PDF content for testing
        pdf_content = b"""%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj

4 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
72 720 Td
(Sample Resume Content) Tj
ET
endstream
endobj

xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000204 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
297
%%EOF"""
        
        files = {'file': ('test_resume.pdf', pdf_content, 'application/pdf')}
        
        success, response = self.run_test(
            "Resume Upload",
            "POST",
            "resumes/upload",
            200,
            files=files
        )
        
        if success and 'id' in response:
            self.resume_id = response['id']
            return True
        return False

    def test_resume_analysis(self):
        """Test resume AI analysis"""
        if not hasattr(self, 'resume_id'):
            self.log_test("Resume Analysis", False, "No resume uploaded to analyze")
            return False
            
        print("🔄 Starting AI analysis (this may take 10-15 seconds)...")
        success, response = self.run_test(
            "Resume AI Analysis",
            "POST",
            f"resumes/{self.resume_id}/analyze",
            200
        )
        
        if success:
            # Verify analysis structure
            required_fields = ['technical_skills', 'soft_skills', 'certifications', 
                             'tools_and_frameworks', 'education', 'domain_expertise', 'summary']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                self.log_test("Resume Analysis Structure", False, f"Missing fields: {missing_fields}")
                return False
            else:
                self.log_test("Resume Analysis Structure", True)
                return True
        return False

    def test_get_resumes(self):
        """Test getting user's resumes"""
        success, response = self.run_test(
            "Get User Resumes",
            "GET",
            "resumes",
            200
        )
        
        if success and isinstance(response, list):
            self.log_test("Resume List Format", True)
            return True
        return False

    def test_get_single_resume(self):
        """Test getting a single resume"""
        if not hasattr(self, 'resume_id'):
            self.log_test("Get Single Resume", False, "No resume ID available")
            return False
            
        success, response = self.run_test(
            "Get Single Resume",
            "GET",
            f"resumes/{self.resume_id}",
            200
        )
        return success

    def test_job_search(self):
        """Test job search functionality"""
        success, response = self.run_test(
            "Job Search",
            "GET",
            "jobs/search?query=software engineer&num_pages=1",
            200
        )
        
        if success and 'data' in response and isinstance(response['data'], list):
            self.job_data = response['data'][0] if response['data'] else None
            if self.job_data:
                self.log_test("Job Search Data Structure", True)
                return True
            else:
                self.log_test("Job Search Data Structure", False, "No job data returned")
                return False
        return False

    def test_job_matching(self):
        """Test job matching functionality"""
        if not hasattr(self, 'resume_id') or not hasattr(self, 'job_data'):
            self.log_test("Job Matching", False, "Missing resume ID or job data")
            return False
        
        print("🔄 Starting job matching (this may take 10-15 seconds)...")
        
        # Prepare job data for matching (same format as frontend)
        job_data_for_match = {
            "job_id": self.job_data.get('job_id', 'test_job'),
            "job_title": self.job_data.get('job_title', 'Software Engineer'),
            "employer_name": self.job_data.get('employer_name', 'Test Company'),
            "job_description": self.job_data.get('job_description', 'Test job description'),
            "job_required_skills": self.job_data.get('job_required_skills', ['Python', 'React']),
            "job_city": self.job_data.get('job_city', 'Remote'),
            "job_country": self.job_data.get('job_country', 'US')
        }
        
        # Use query parameters like the frontend does
        params = {
            'resume_id': self.resume_id,
            'job_data': json.dumps(job_data_for_match)
        }
        
        url = f"{self.api_url}/jobs/match"
        test_headers = {}
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        try:
            response = requests.post(url, params=params, headers=test_headers, timeout=30)
            success = response.status_code == 200
            
            if success:
                self.log_test("Job Matching", True)
                try:
                    response_data = response.json()
                    # Verify match structure
                    required_fields = ['match_score', 'skill_gaps', 'matched_skills', 
                                     'recommendations', 'ats_score']
                    missing_fields = [field for field in required_fields if field not in response_data]
                    
                    if missing_fields:
                        self.log_test("Job Match Structure", False, f"Missing fields: {missing_fields}")
                        return False
                    else:
                        self.log_test("Job Match Structure", True)
                        self.match_id = response_data.get('id')
                        return True
                except:
                    return True
            else:
                error_msg = f"Expected 200, got {response.status_code}"
                try:
                    error_detail = response.json().get('detail', '')
                    if error_detail:
                        error_msg += f" - {error_detail}"
                except:
                    pass
                self.log_test("Job Matching", False, error_msg)
                return False
        except Exception as e:
            self.log_test("Job Matching", False, f"Request failed: {str(e)}")
            return False

    def test_get_matches(self):
        """Test getting job matches for a resume"""
        if not hasattr(self, 'resume_id'):
            self.log_test("Get Job Matches", False, "No resume ID available")
            return False
            
        success, response = self.run_test(
            "Get Job Matches",
            "GET",
            f"matches/{self.resume_id}",
            200
        )
        
        if success and isinstance(response, list):
            self.log_test("Job Matches List Format", True)
            return True
        return False

    def test_unauthorized_access(self):
        """Test that protected endpoints require authentication"""
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        success, _ = self.run_test(
            "Unauthorized Access Protection",
            "GET",
            "resumes",
            401
        )
        
        # Restore token
        self.token = original_token
        return success

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting AI Resume Screening System Backend Tests")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Authentication tests
        print("\n🔐 Authentication Tests")
        if not self.test_user_registration():
            print("❌ Registration failed - stopping tests")
            return False
            
        self.test_user_login()
        self.test_get_current_user()
        self.test_unauthorized_access()
        
        # Resume tests
        print("\n📄 Resume Management Tests")
        if not self.test_resume_upload():
            print("❌ Resume upload failed - skipping analysis tests")
        else:
            self.test_resume_analysis()
            self.test_get_resumes()
            self.test_get_single_resume()
        
        # Job tests
        print("\n💼 Job Search & Matching Tests")
        if self.test_job_search():
            self.test_job_matching()
            self.test_get_matches()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

def main():
    tester = ResumeAITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    results = {
        "timestamp": datetime.now().isoformat(),
        "total_tests": tester.tests_run,
        "passed_tests": tester.tests_passed,
        "success_rate": (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0,
        "test_details": tester.test_results
    }
    
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())