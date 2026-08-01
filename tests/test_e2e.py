#!/usr/bin/env python3

import requests
import json
import time
import os
import sys

BASE_URL = os.environ.get("TEST_BASE_URL", "http://localhost:8001/api")


class E2ETestRunner:
    def __init__(self):
        self.session = requests.Session()
        self.token = None
        self.user_id = None
        self.resume_id = None
        self.passed = 0
        self.failed = 0
        self.errors = []

    def log(self, status, name, detail=""):
        icon = "PASS" if status == "pass" else "FAIL"
        print(f"  [{icon}] {name}" + (f" - {detail}" if detail else ""))
        if status == "pass":
            self.passed += 1
        else:
            self.failed += 1
            self.errors.append(f"{name}: {detail}")

    def test_health(self):
        print("\n1. Health Check")
        try:
            r = self.session.get(f"{BASE_URL}/health", timeout=10)
            if r.status_code == 200:
                data = r.json()
                if data.get("status") == "healthy":
                    self.log("pass", "GET /health", "200 OK, healthy")
                else:
                    self.log("fail", "GET /health", f"Unexpected body: {data}")
            else:
                self.log("fail", "GET /health", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /health", str(e))

    def test_register(self):
        print("\n2. User Registration")
        try:
            r = self.session.post(f"{BASE_URL}/auth/register", json={
                "email": "e2e-test-user@example.com",
                "password": "TestPass123!",
                "name": "E2E Test User"
            }, timeout=10)
            if r.status_code == 200:
                data = r.json()
                self.token = data["token"]
                self.user_id = data["user"]["id"]
                self.session.headers["Authorization"] = f"Bearer {self.token}"
                self.log("pass", "POST /auth/register", f"User ID: {self.user_id}")
            elif r.status_code == 400 and "already registered" in r.text:
                self.log("pass", "POST /auth/register", "User exists, trying login")
                self.test_login()
            else:
                self.log("fail", "POST /auth/register", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "POST /auth/register", str(e))

    def test_login(self):
        print("\n3. User Login")
        try:
            r = self.session.post(f"{BASE_URL}/auth/login", json={
                "email": "e2e-test-user@example.com",
                "password": "TestPass123!"
            }, timeout=10)
            if r.status_code == 200:
                data = r.json()
                self.token = data["token"]
                self.user_id = data["user"]["id"]
                self.session.headers["Authorization"] = f"Bearer {self.token}"
                self.log("pass", "POST /auth/login", f"Token received")
            else:
                self.log("fail", "POST /auth/login", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "POST /auth/login", str(e))

    def test_get_me(self):
        print("\n4. Get Current User")
        try:
            r = self.session.get(f"{BASE_URL}/auth/me", timeout=10)
            if r.status_code == 200:
                data = r.json()
                self.log("pass", "GET /auth/me", f"Name: {data.get('name')}, Email: {data.get('email')}")
            else:
                self.log("fail", "GET /auth/me", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /auth/me", str(e))

    def test_google_auth_endpoint(self):
        print("\n5. Google Auth Endpoint")
        try:
            r = self.session.post(f"{BASE_URL}/auth/google", json={
                "credential": "invalid-test-credential"
            }, timeout=10)
            if r.status_code == 401:
                self.log("pass", "POST /auth/google", "Correctly rejected invalid credential (401)")
            else:
                self.log("fail", "POST /auth/google", f"Expected 401, got {r.status_code}")
        except Exception as e:
            self.log("fail", "POST /auth/google", str(e))

    def test_unauthorized_access(self):
        print("\n6. Unauthorized Access")
        try:
            r = requests.get(f"{BASE_URL}/resumes", timeout=10)
            if r.status_code in [401, 403]:
                self.log("pass", "GET /resumes (no auth)", f"Correctly blocked ({r.status_code})")
            else:
                self.log("fail", "GET /resumes (no auth)", f"Expected 401/403, got {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /resumes (no auth)", str(e))

    def test_resume_upload(self):
        print("\n7. Resume Upload (PDF)")
        try:
            test_resume = b"""%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 200 >>
stream
BT /F1 24 Tf 100 700 Td (John Doe) Tj ET
BT /F1 12 Tf 100 670 Td (Email: john.doe@example.com) Tj ET
BT /F1 12 Tf 100 650 Td (Phone: 555-123-4567) Tj ET
BT /F1 12 Tf 100 630 Td (Summary: Experienced software engineer with 5 years) Tj ET
BT /F1 12 Tf 100 610 Td (of experience in Python, JavaScript, React, and Node.js) Tj ET
BT /F1 12 Tf 100 590 Td (Skills: Python, JavaScript, React, Node.js, SQL, Git) Tj ET
BT /F1 12 Tf 100 570 Td (Education: BS Computer Science, MIT, 2020) Tj ET
BT /F1 12 Tf 100 550 Td (Experience: Software Engineer at Google, 2020-2023) Tj ET
BT /F1 12 Tf 100 530 Td (Developed scalable microservices and REST APIs) Tj ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000266 00000 n 
0000000360 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
439
%%EOF"""
            files = {"file": ("test_resume.pdf", test_resume, "application/pdf")}
            r = self.session.post(f"{BASE_URL}/resumes/upload", files=files, timeout=30)
            if r.status_code == 200:
                data = r.json()
                self.resume_id = data["id"]
                self.log("pass", "POST /resumes/upload", f"Resume ID: {self.resume_id}")
            elif r.status_code == 409:
                detail = r.json().get("detail", {})
                self.resume_id = detail.get("existing_resume_id")
                self.log("pass", "POST /resumes/upload", f"Duplicate detected, resume ID: {self.resume_id}")
            else:
                self.log("fail", "POST /resumes/upload", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "POST /resumes/upload", str(e))

    def test_list_resumes(self):
        print("\n8. List Resumes")
        try:
            r = self.session.get(f"{BASE_URL}/resumes", timeout=10)
            if r.status_code == 200:
                data = r.json()
                self.log("pass", "GET /resumes", f"Found {len(data)} resume(s)")
                if data and not self.resume_id:
                    self.resume_id = data[0]["id"]
            else:
                self.log("fail", "GET /resumes", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /resumes", str(e))

    def test_analyze_resume(self):
        print("\n9. Analyze Resume")
        if not self.resume_id:
            self.log("fail", "POST /resumes/analyze", "No resume ID available")
            return
        try:
            r = self.session.post(f"{BASE_URL}/resumes/{self.resume_id}/analyze", timeout=60)
            if r.status_code == 200:
                data = r.json()
                has_analysis = bool(data.get("analysis_data"))
                self.log("pass", "POST /resumes/analyze", f"Analysis present: {has_analysis}")
            else:
                self.log("fail", "POST /resumes/analyze", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "POST /resumes/analyze", str(e))

    def test_resume_detail(self):
        print("\n10. Get Resume Detail")
        if not self.resume_id:
            self.log("fail", "GET /resumes/{id}", "No resume ID available")
            return
        try:
            r = self.session.get(f"{BASE_URL}/resumes/{self.resume_id}", timeout=10)
            if r.status_code == 200:
                data = r.json()
                self.log("pass", "GET /resumes/{id}", f"Filename: {data.get('filename')}")
            else:
                self.log("fail", "GET /resumes/{id}", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /resumes/{id}", str(e))

    def test_ats_score(self):
        print("\n11. ATS Score")
        if not self.resume_id:
            self.log("fail", "POST /resumes/{id}/ats-score", "No resume ID available")
            return
        try:
            r = self.session.post(f"{BASE_URL}/resumes/{self.resume_id}/ats-analysis",
                json={"job_description": "Software Engineer with Python and React experience"},
                timeout=30)
            if r.status_code == 200:
                data = r.json()
                score = data.get("ats_score", {}).get("overall", "N/A")
                self.log("pass", "POST /resumes/{id}/ats-score", f"Score: {score}")
            else:
                self.log("fail", "POST /resumes/{id}/ats-score", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "POST /resumes/{id}/ats-score", str(e))

    def test_suggestions(self):
        print("\n12. AI Suggestions")
        if not self.resume_id:
            self.log("fail", "GET /resumes/{id}/suggestions", "No resume ID available")
            return
        try:
            r = self.session.post(f"{BASE_URL}/resumes/{self.resume_id}/suggestions", timeout=30)
            if r.status_code == 200:
                data = r.json()
                count = len(data) if isinstance(data, list) else len(data.get("suggestions", []))
                self.log("pass", "GET /resumes/{id}/suggestions", f"Got {count} suggestion(s)")
            else:
                self.log("fail", "GET /resumes/{id}/suggestions", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "GET /resumes/{id}/suggestions", str(e))

    def test_job_search(self):
        print("\n13. Job Search")
        try:
            r = self.session.get(f"{BASE_URL}/jobs/search?query=software+engineer&location=remote", timeout=15)
            if r.status_code == 200:
                data = r.json()
                count = len(data) if isinstance(data, list) else 0
                self.log("pass", "GET /jobs/search", f"Found {count} job(s)")
            else:
                self.log("fail", "GET /jobs/search", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /jobs/search", str(e))

    def test_skill_gap(self):
        print("\n14. Skill Gap Analysis")
        if not self.resume_id:
            self.log("fail", "POST /resumes/{id}/skill-gap", "No resume ID available")
            return
        try:
            r = self.session.post(f"{BASE_URL}/resumes/{self.resume_id}/skill-gap",
                json={"job_id": "test-job-1", "job_title": "Software Engineer", "employer_name": "TechCorp", "job_description": "Python, React, Docker, AWS, PostgreSQL required"},
                timeout=30)
            if r.status_code == 200:
                data = r.json()
                matched = len(data.get("matched_skills", []))
                missing = len(data.get("missing_skills", []))
                self.log("pass", "POST /resumes/{id}/skill-gap", f"Matched: {matched}, Missing: {missing}")
            else:
                self.log("fail", "POST /resumes/{id}/skill-gap", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "POST /resumes/{id}/skill-gap", str(e))

    def test_version_control(self):
        print("\n15. Version Control")
        if not self.resume_id:
            self.log("fail", "GET /resumes/{id}/versions", "No resume ID available")
            return
        try:
            r = self.session.get(f"{BASE_URL}/resumes/{self.resume_id}/versions", timeout=10)
            if r.status_code == 200:
                data = r.json()
                count = len(data) if isinstance(data, list) else 0
                self.log("pass", "GET /resumes/{id}/versions", f"{count} version(s)")
            else:
                self.log("fail", "GET /resumes/{id}/versions", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /resumes/{id}/versions", str(e))

    def test_career_conversations(self):
        print("\n16. Career Advisor - List Conversations")
        try:
            r = self.session.get(f"{BASE_URL}/career/conversations", timeout=10)
            if r.status_code == 200:
                data = r.json()
                count = len(data) if isinstance(data, list) else 0
                self.log("pass", "GET /career/conversations", f"{count} conversation(s)")
            else:
                self.log("fail", "GET /career/conversations", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /career/conversations", str(e))

    def test_career_chat(self):
        print("\n17. Career Advisor - Send Message")
        try:
            r = self.session.post(f"{BASE_URL}/career/conversations", json={
                "message": "What skills should I focus on for a backend role?"
            }, timeout=120)
            if r.status_code == 200:
                data = r.json()
                conv_id = data.get("conversation_id", "unknown")
                self.log("pass", "POST /career/conversations", f"Conversation ID: {conv_id}")
            else:
                self.log("fail", "POST /career/conversations", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "POST /career/conversations", str(e))

    def test_roadmap_generate(self):
        print("\n18. Learning Roadmap - Generate")
        try:
            r = self.session.post(f"{BASE_URL}/roadmaps/generate", json={
                "target_role": "Full Stack Developer",
                "current_skills": ["Python", "HTML", "CSS"]
            }, timeout=120)
            if r.status_code == 200:
                data = r.json()
                roadmap_id = data.get("id", "unknown")
                skills_count = len(data.get("skills", []))
                self.log("pass", "POST /roadmaps/generate", f"Roadmap ID: {roadmap_id}, Skills: {skills_count}")
            else:
                self.log("fail", "POST /roadmaps/generate", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "POST /roadmaps/generate", str(e))

    def test_roadmap_list(self):
        print("\n19. Learning Roadmap - List")
        try:
            r = self.session.get(f"{BASE_URL}/roadmaps", timeout=10)
            if r.status_code == 200:
                data = r.json()
                count = len(data) if isinstance(data, list) else 0
                self.log("pass", "GET /roadmaps", f"{count} roadmap(s)")
            else:
                self.log("fail", "GET /roadmaps", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /roadmaps", str(e))

    def test_mock_interview_start(self):
        print("\n20. Mock Interview - Start")
        try:
            r = self.session.post(f"{BASE_URL}/interviews/start", json={
                "interview_type": "hr",
                "difficulty": "easy"
            }, timeout=120)
            if r.status_code == 200:
                data = r.json()
                interview_id = data.get("id", "unknown")
                questions = len(data.get("questions", []))
                self.log("pass", "POST /interviews/start", f"Interview ID: {interview_id}, Questions: {questions}")
            else:
                self.log("fail", "POST /interviews/start", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "POST /interviews/start", str(e))

    def test_mock_interview_list(self):
        print("\n21. Mock Interview - List")
        try:
            r = self.session.get(f"{BASE_URL}/interviews", timeout=10)
            if r.status_code == 200:
                data = r.json()
                count = len(data) if isinstance(data, list) else 0
                self.log("pass", "GET /interviews", f"{count} interview(s)")
            else:
                self.log("fail", "GET /interviews", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "GET /interviews", str(e))

    def test_profile_update(self):
        print("\n22. Profile Update")
        try:
            r = self.session.put(f"{BASE_URL}/auth/profile", json={
                "name": "E2E Test User Updated"
            }, timeout=10)
            if r.status_code == 200:
                data = r.json()
                self.log("pass", "PUT /auth/profile", f"Name: {data.get('name')}")
            else:
                self.log("fail", "PUT /auth/profile", f"Status {r.status_code}: {r.text[:200]}")
        except Exception as e:
            self.log("fail", "PUT /auth/profile", str(e))

    def test_resume_delete(self):
        print("\n23. Resume Delete")
        if not self.resume_id:
            self.log("fail", "DELETE /resumes/{id}", "No resume ID available")
            return
        try:
            r = self.session.delete(f"{BASE_URL}/resumes/{self.resume_id}", timeout=10)
            if r.status_code == 200:
                self.log("pass", "DELETE /resumes/{id}", "Resume deleted")
            else:
                self.log("fail", "DELETE /resumes/{id}", f"Status {r.status_code}")
        except Exception as e:
            self.log("fail", "DELETE /resumes/{id}", str(e))

    def run_all(self):
        print("=" * 60)
        print("  END-TO-END TEST SUITE")
        print(f"  Target: {BASE_URL}")
        print("=" * 60)

        self.test_health()
        self.test_register()
        self.test_login()
        self.test_get_me()
        self.test_google_auth_endpoint()
        self.test_unauthorized_access()
        self.test_resume_upload()
        self.test_list_resumes()
        self.test_analyze_resume()
        self.test_resume_detail()
        self.test_ats_score()
        self.test_suggestions()
        self.test_job_search()
        self.test_skill_gap()
        self.test_version_control()
        self.test_career_conversations()
        self.test_career_chat()
        self.test_roadmap_generate()
        self.test_roadmap_list()
        self.test_mock_interview_start()
        self.test_mock_interview_list()
        self.test_profile_update()
        self.test_resume_delete()

        print("\n" + "=" * 60)
        print(f"  RESULTS: {self.passed} passed, {self.failed} failed")
        print("=" * 60)

        if self.errors:
            print("\n  FAILED TESTS:")
            for err in self.errors:
                print(f"    - {err}")

        return self.failed == 0


if __name__ == "__main__":
    runner = E2ETestRunner()
    success = runner.run_all()
    sys.exit(0 if success else 1)
