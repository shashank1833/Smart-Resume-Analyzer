#!/usr/bin/env python3

import requests
import json
import time
from datetime import datetime, timezone
import io
from typing import Dict, Any

# Backend URL from frontend .env
BASE_URL = "https://analysis-portal-2.preview.emergentagent.com/api"

class AuditDataGenerator:
    def __init__(self):
        self.base_url = BASE_URL
        self.token = None
        self.user_id = None
        self.session = requests.Session()
        self.resume_id = None
    
    def authenticate(self) -> bool:
        """Authenticate and get token"""
        register_data = {
            "email": "alice.smith@resume-platform.com",
            "password": "SecurePass123!",
            "name": "Alice Smith"
        }
        
        try:
            # Try login first
            login_data = {
                "email": register_data["email"],
                "password": register_data["password"]
            }
            response = self.session.post(f"{self.base_url}/auth/login", json=login_data)
            
            if response.status_code == 200:
                data = response.json()
                self.token = data["token"]
                self.user_id = data["user"]["id"]
                self.session.headers.update({"Authorization": f"Bearer {self.token}"})
                print(f"✅ Authenticated - User ID: {self.user_id}")
                return True
            else:
                print(f"❌ Authentication failed: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Authentication error: {str(e)}")
            return False
    
    def create_sample_resume_pdf(self) -> bytes:
        """Create a sample PDF content for testing"""
        # Simple PDF content - just basic text for testing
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
/Resources <<
/Font <<
/F1 5 0 R
>>
>>
>>
endobj

4 0 obj
<<
/Length 85
>>
stream
BT
/F1 12 Tf
72 720 Td
(Alice Smith - Software Engineer) Tj
0 -15 Td
(Experience: 5 years in Python, JavaScript, React) Tj
0 -15 Td
(Skills: Full-stack development, AI/ML, DevOps) Tj
ET
endstream
endobj

5 0 obj
<<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
endobj

xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000271 00000 n 
0000000405 00000 n 
trailer
<<
/Size 6
/Root 1 0 R
>>
startxref
476
%%EOF"""
        return pdf_content
    
    def upload_resume(self) -> bool:
        """Upload a sample resume to generate audit events"""
        try:
            pdf_content = self.create_sample_resume_pdf()
            
            files = {
                'file': ('alice_smith_resume.pdf', io.BytesIO(pdf_content), 'application/pdf')
            }
            
            response = self.session.post(f"{self.base_url}/resumes/upload", files=files)
            
            if response.status_code == 200:
                data = response.json()
                self.resume_id = data.get("id")
                print(f"✅ Resume uploaded successfully - Resume ID: {self.resume_id}")
                return True
            else:
                print(f"❌ Resume upload failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Resume upload error: {str(e)}")
            return False
    
    def analyze_resume(self) -> bool:
        """Analyze the uploaded resume"""
        if not self.resume_id:
            return False
            
        try:
            response = self.session.post(f"{self.base_url}/resumes/{self.resume_id}/analyze")
            
            if response.status_code == 200:
                print(f"✅ Resume analyzed successfully")
                return True
            else:
                print(f"❌ Resume analysis failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Resume analysis error: {str(e)}")
            return False
    
    def test_job_matching(self) -> bool:
        """Test job matching to generate more events"""
        if not self.resume_id:
            return False
            
        try:
            job_data = {
                "title": "Senior Software Engineer",
                "company": "Tech Innovations Inc",
                "description": "We are seeking a Senior Software Engineer with 5+ years of experience in Python, JavaScript, and React. Strong background in full-stack development and AI/ML preferred.",
                "requirements": [
                    "5+ years of software development experience",
                    "Proficiency in Python and JavaScript", 
                    "Experience with React framework",
                    "Knowledge of AI/ML concepts",
                    "Full-stack development experience"
                ]
            }
            
            response = self.session.post(f"{self.base_url}/jobs/match", json={
                "resume_id": self.resume_id,
                "job_data": job_data
            })
            
            if response.status_code == 200:
                print(f"✅ Job matching completed successfully")
                return True
            else:
                print(f"❌ Job matching failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Job matching error: {str(e)}")
            return False
    
    def generate_test_data(self) -> bool:
        """Generate test data for audit trails"""
        print("🚀 Generating test data for audit trails...")
        print("=" * 50)
        
        if not self.authenticate():
            return False
        
        # Upload resume
        if not self.upload_resume():
            return False
        
        # Small delay to ensure timestamp differences
        time.sleep(1)
        
        # Analyze resume
        if not self.analyze_resume():
            return False
            
        time.sleep(1)
        
        # Test job matching
        if not self.test_job_matching():
            return False
        
        print("✅ Test data generation completed!")
        return True

def main():
    generator = AuditDataGenerator()
    
    if generator.generate_test_data():
        print("\n🎯 Now running audit API tests with real data...")
        
        # Import and run the main audit tests
        import subprocess
        import sys
        
        result = subprocess.run([sys.executable, "/app/backend_test.py"], 
                              capture_output=True, text=True)
        
        print(result.stdout)
        if result.stderr:
            print("STDERR:", result.stderr)
            
        return result.returncode == 0
    else:
        print("❌ Failed to generate test data")
        return False

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)