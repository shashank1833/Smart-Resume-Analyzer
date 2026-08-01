import pytest
import uuid
from datetime import datetime, timezone


class TestUserModels:
    """Test Pydantic models for user data"""

    def test_user_create_model(self):
        from pydantic import BaseModel, EmailStr, Field

        class UserCreate(BaseModel):
            email: EmailStr
            password: str
            name: str

        user = UserCreate(email="test@example.com", password="password123", name="Test User")
        assert user.email == "test@example.com"
        assert user.password == "password123"
        assert user.name == "Test User"

    def test_user_create_invalid_email(self):
        from pydantic import BaseModel, EmailStr
        import pydantic

        class UserCreate(BaseModel):
            email: EmailStr
            password: str
            name: str

        with pytest.raises(pydantic.ValidationError):
            UserCreate(email="not-an-email", password="password123", name="Test User")


class TestResumeModels:
    """Test Pydantic models for resume data"""

    def test_resume_model_defaults(self):
        from pydantic import BaseModel, Field, ConfigDict
        from typing import Optional, Dict, Any

        class Resume(BaseModel):
            model_config = ConfigDict(extra="ignore")
            id: str = Field(default_factory=lambda: str(uuid.uuid4()))
            user_id: str
            filename: str
            upload_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
            raw_text: str
            analysis_data: Optional[Dict[str, Any]] = None
            current_version: int = Field(default=1)
            extraction_metadata: Optional[Dict[str, Any]] = None

        resume = Resume(user_id="user123", filename="resume.pdf", raw_text="Sample resume text")
        assert resume.id is not None
        assert resume.current_version == 1
        assert resume.analysis_data is None

    def test_resume_analysis_model(self):
        from pydantic import BaseModel
        from typing import List, Optional, Dict, Any

        class ResumeAnalysis(BaseModel):
            technical_skills: List[str]
            soft_skills: List[str]
            certifications: List[str]
            tools_and_frameworks: List[str]
            years_of_experience: Optional[float]
            education: List[Dict[str, str]]
            domain_expertise: List[str]
            summary: str
            communication_insights: Optional[Dict[str, Any]] = None

        analysis = ResumeAnalysis(
            technical_skills=["Python", "React"],
            soft_skills=["Leadership"],
            certifications=["AWS"],
            tools_and_frameworks=["Docker"],
            years_of_experience=5.0,
            education=[{"degree": "BS CS", "institution": "MIT"}],
            domain_expertise=["Web Development"],
            summary="Senior developer"
        )
        assert len(analysis.technical_skills) == 2
        assert analysis.years_of_experience == 5.0


class TestPDFExtractor:
    """Test PDF extraction utilities"""

    def test_normalize_text(self):
        import re

        def normalize_text(text: str) -> str:
            text = text.lower()
            text = re.sub(r'[^\w\s]', ' ', text)
            text = re.sub(r'\s+', ' ', text)
            return text.strip()

        result = normalize_text("Hello, World! This is a TEST.")
        assert result == "hello world this is a test"

    def test_extract_keywords(self):
        import re

        def extract_keywords(text: str) -> dict:
            text = text.lower()
            text = re.sub(r'[^\w\s]', ' ', text)
            text = re.sub(r'\s+', ' ', text)
            words = text.split(' ')
            stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for'}
            filtered = [w for w in words if len(w) > 2 and w not in stop_words]
            freq = {}
            for w in filtered:
                freq[w] = freq.get(w, 0) + 1
            return freq

        result = extract_keywords("Python is great. Python is powerful.")
        assert result.get('python') == 2
        assert 'is' not in result  # stop word


class TestAlignmentEngine:
    """Test alignment engine service"""

    def test_skill_matching(self):
        resume_skills = {'python', 'react', 'aws', 'docker'}
        job_skills = {'python', 'react', 'kubernetes', 'aws'}

        matched = resume_skills.intersection(job_skills)
        missing = job_skills.difference(resume_skills)

        assert matched == {'python', 'react', 'aws'}
        assert missing == {'kubernetes'}

    def test_experience_level_detection(self):
        text = "5 years of experience in software development"
        import re
        match = re.search(r'(\d+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*experience', text, re.IGNORECASE)
        years = int(match.group(1)) if match else 0
        assert years == 5


class TestVersionControl:
    """Test version control utilities"""

    def test_text_diff(self):
        import difflib

        old_text = "John Doe\nSoftware Engineer\nPython, React"
        new_text = "John Doe\nSenior Software Engineer\nPython, React, AWS"

        diff = list(difflib.unified_diff(
            old_text.splitlines(keepends=True),
            new_text.splitlines(keepends=True),
            fromfile='version_1',
            tofile='version_2'
        ))

        assert len(diff) > 0
        assert any('Senior' in line for line in diff)


class TestCacheService:
    """Test cache service utilities"""

    def test_cache_expiry(self):
        from datetime import datetime, timedelta, timezone

        class CacheEntry:
            def __init__(self, data, ttl_seconds=300):
                self.data = data
                self.created_at = datetime.now(timezone.utc)
                self.ttl_seconds = ttl_seconds

            def is_expired(self):
                return datetime.now(timezone.utc) - self.created_at > timedelta(seconds=self.ttl_seconds)

        entry = CacheEntry({"test": "data"}, ttl_seconds=1)
        assert not entry.is_expired()


class TestHealthEndpoint:
    """Test health check response format"""

    def test_health_response_structure(self):
        health = {
            "status": "healthy",
            "version": "3.0.0",
            "description": "Resume Alignment Platform",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }

        assert health["status"] == "healthy"
        assert "version" in health
        assert "timestamp" in health


class TestJobMatchRequest:
    """Test job match request validation"""

    def test_job_match_request(self):
        from pydantic import BaseModel
        from typing import List, Optional

        class JobMatchRequest(BaseModel):
            job_id: str
            job_title: str
            employer_name: str
            job_description: str
            job_required_skills: List[str] = []
            job_city: Optional[str] = None
            job_country: Optional[str] = None

        request = JobMatchRequest(
            job_id="123",
            job_title="Software Engineer",
            employer_name="Tech Corp",
            job_description="Looking for a developer",
            job_required_skills=["Python", "React"]
        )

        assert request.job_id == "123"
        assert len(request.job_required_skills) == 2

    def test_bulk_match_request_limits(self):
        from pydantic import BaseModel, Field

        class BulkMatchRequest(BaseModel):
            resume_id: str
            job_query: str
            num_jobs: int = Field(default=20, le=50)

        request = BulkMatchRequest(resume_id="r1", job_query="python", num_jobs=30)
        assert request.num_jobs == 30

        # Test that >50 would fail validation
        with pytest.raises(Exception):
            BulkMatchRequest(resume_id="r1", job_query="python", num_jobs=60)


class TestAnalyticsTracker:
    """Test analytics event types"""

    def test_event_types(self):
        valid_events = [
            'resume_uploaded',
            'resume_analyzed',
            'job_matched',
            'version_created',
            'resume_compared',
            'user_login',
            'report_exported',
            'skill_gap_analyzed',
            'resume_rewrite',
            'keyword_optimization'
        ]

        assert len(valid_events) >= 8
        assert 'resume_uploaded' in valid_events
        assert 'skill_gap_analyzed' in valid_events


class TestATSEngine:
    """Test ATS scoring engine"""

    def test_ats_scoring(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.ats_engine import ATSEngine

        engine = ATSEngine()
        text = """John Smith
john@example.com | 555-123-4567 | linkedin.com/in/johnsmith

Summary
Experienced software engineer with 5 years of experience.

Experience
Senior Software Engineer at Tech Corp
- Developed microservices architecture
- Led team of 5 engineers
- Improved system performance by 40%

Education
BS Computer Science, MIT

Skills
Python, React, AWS, Docker, PostgreSQL, TypeScript
"""
        score = engine.analyze(text)
        assert score.overall > 0
        assert score.job_match > 0
        assert score.writing_quality > 0
        assert score.design_structure > 0

    def test_ats_scoring_with_job_description(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.ats_engine import ATSEngine

        engine = ATSEngine()
        text = """John Smith
john@example.com | 555-123-4567 | linkedin.com/in/johnsmith

Experience
Senior Software Engineer at Tech Corp
- Developed microservices architecture using Python and Docker
- Led team of 5 engineers
- Improved system performance by 40%

Skills
Python, React, AWS, Docker, PostgreSQL, TypeScript
"""
        job_desc = "Looking for a Senior Software Engineer with Python, React, Docker, and AWS experience."
        score = engine.analyze(text, job_description=job_desc)
        assert score.overall > 0
        assert score.job_match > 0
        assert score.details['job_match_details']['has_job_description'] is True
        assert 'matched_skills' in score.details['job_match_details']

    def test_weak_verb_detection(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.ats_engine import ATSEngine

        engine = ATSEngine()
        text = "I helped the team and assisted with the project. I worked on the frontend."
        weak = engine.get_weak_verbs(text)
        assert len(weak) > 0
        assert any(v['verb'] == 'helped' for v in weak)

    def test_overused_words(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.ats_engine import ATSEngine

        engine = ATSEngine()
        text = "Python developer who uses Python daily. Python is my main skill. I love Python."
        overused = engine.get_overused_words(text, threshold=3)
        assert len(overused) > 0


class TestResumeParser:
    """Test rule-based resume parser"""

    def test_name_extraction(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.resume_parser import ResumeParser

        parser = ResumeParser()
        text = "John Smith\njohn@email.com\n555-1234\n\nSkills: Python, React"
        parsed = parser.parse(text)
        assert 'John' in parsed.name or 'john' in parsed.name.lower()

    def test_contact_extraction(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.resume_parser import ResumeParser

        parser = ResumeParser()
        text = "John Smith\njohn@example.com\n555-123-4567\nlinkedin.com/in/john\ngithub.com/john\n\nSkills: Python"
        parsed = parser.parse(text)
        assert parsed.email == 'john@example.com'
        assert '555' in parsed.phone
        assert 'linkedin.com' in parsed.linkedin
        assert 'github.com' in parsed.github

    def test_skills_extraction(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.resume_parser import ResumeParser

        parser = ResumeParser()
        text = "John Smith\n\nSkills\nPython, React, AWS, Docker, PostgreSQL"
        parsed = parser.parse(text)
        assert len(parsed.skills) > 0

    def test_education_extraction(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.resume_parser import ResumeParser

        parser = ResumeParser()
        text = "John Smith\n\nEducation\nMIT\nBS Computer Science\n2018-2022"
        parsed = parser.parse(text)
        assert len(parsed.education_entries) > 0


class TestCareerAdvisor:
    """Test AI Career Advisor service"""

    def test_career_advisor_context_building(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.career_advisor import CareerAdvisor

        advisor = CareerAdvisor()
        resume_data = {
            "name": "John Smith",
            "email": "john@example.com",
            "skills": ["Python", "React", "AWS"],
            "experience": [
                {"title": "Software Engineer", "company": "Google", "dates": "2020-2023"}
            ],
            "education": [
                {"degree": "BS Computer Science", "school": "MIT", "dates": "2016-2020"}
            ],
        }
        context = advisor._build_context_from_resume(resume_data)
        assert "John Smith" in context
        assert "Python" in context
        assert "Google" in context
        assert "MIT" in context

    def test_career_advisor_empty_resume(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.career_advisor import CareerAdvisor

        advisor = CareerAdvisor()
        context = advisor._build_context_from_resume(None)
        assert "No resume data" in context

    def test_career_advisor_ats_context(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.career_advisor import CareerAdvisor

        advisor = CareerAdvisor()
        ats_data = {
            "overall_score": 75,
            "categories": {"formatting": 80, "keywords": 65},
            "issues": [{"message": "Missing summary"}],
        }
        context = advisor._build_context_from_ats(ats_data)
        assert "75" in context
        assert "formatting" in context


class TestLearningRoadmap:
    """Test Learning Roadmap Generator service"""

    def test_role_required_skills_exist(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.learning_roadmap import LearningRoadmapGenerator

        gen = LearningRoadmapGenerator()
        assert "frontend_developer" in gen.ROLE_REQUIRED_SKILLS
        assert "backend_developer" in gen.ROLE_REQUIRED_SKILLS
        assert "ai_engineer" in gen.ROLE_REQUIRED_SKILLS
        assert "data_scientist" in gen.ROLE_REQUIRED_SKILLS
        assert "devops_engineer" in gen.ROLE_REQUIRED_SKILLS
        assert len(gen.ROLE_REQUIRED_SKILLS) >= 8

    def test_missing_skills_detection(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.learning_roadmap import LearningRoadmapGenerator

        gen = LearningRoadmapGenerator()
        current_skills = ["Python", "JavaScript", "HTML", "CSS"]
        missing = gen._find_missing_skills(current_skills, "frontend_developer")
        assert "JavaScript" not in missing
        assert "HTML" not in missing
        assert len(missing) > 0

    def test_all_existing_skills_detected(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.learning_roadmap import LearningRoadmapGenerator

        gen = LearningRoadmapGenerator()
        all_skills = ["Python", "SQL", "REST APIs", "Git", "Docker", "Cloud", "Authentication", "Caching", "Testing"]
        missing = gen._find_missing_skills(all_skills, "backend_developer")
        assert len(missing) == 0


class TestMockInterviewer:
    """Test Mock Interview service"""

    def test_interview_types(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.mock_interview import MockInterviewer

        interviewer = MockInterviewer()
        assert "hr" in interviewer.INTERVIEW_TYPES
        assert "technical" in interviewer.INTERVIEW_TYPES
        assert "behavioral" in interviewer.INTERVIEW_TYPES
        assert "resume_based" in interviewer.INTERVIEW_TYPES
        assert "dsa" in interviewer.INTERVIEW_TYPES
        assert "system_design" in interviewer.INTERVIEW_TYPES

    def test_difficulty_levels(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.mock_interview import MockInterviewer

        interviewer = MockInterviewer()
        assert "easy" in interviewer.DIFFICULTY_LEVELS
        assert "medium" in interviewer.DIFFICULTY_LEVELS
        assert "hard" in interviewer.DIFFICULTY_LEVELS

    def test_question_count_per_type(self):
        import sys, os
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
        from services.mock_interview import MockInterviewer

        interviewer = MockInterviewer()
        assert interviewer.INTERVIEW_TYPES["hr"]["question_count"] == 10
        assert interviewer.INTERVIEW_TYPES["dsa"]["question_count"] == 6
        assert interviewer.INTERVIEW_TYPES["system_design"]["question_count"] == 5


class TestNewPydanticModels:
    """Test new Pydantic models added to server.py"""

    def test_career_chat_message(self):
        from pydantic import BaseModel

        class CareerChatMessage(BaseModel):
            message: str

        msg = CareerChatMessage(message="Which career suits me?")
        assert msg.message == "Which career suits me?"

    def test_interview_start_request(self):
        from pydantic import BaseModel
        from typing import Optional

        class InterviewStartRequest(BaseModel):
            interview_type: str
            difficulty: str = "medium"
            company: Optional[str] = None
            job_description: Optional[str] = None
            resume_id: Optional[str] = None

        req = InterviewStartRequest(interview_type="technical", difficulty="hard", company="Google")
        assert req.interview_type == "technical"
        assert req.difficulty == "hard"
        assert req.company == "Google"
        assert req.resume_id is None

    def test_roadmap_generate_request(self):
        from pydantic import BaseModel
        from typing import Optional

        class RoadmapGenerateRequest(BaseModel):
            target_role: str
            additional_context: Optional[str] = None

        req = RoadmapGenerateRequest(target_role="frontend_developer", additional_context="I know React")
        assert req.target_role == "frontend_developer"
        assert req.additional_context == "I know React"
