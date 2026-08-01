from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, status, BackgroundTasks
from google.oauth2 import id_token as google_id_token
from google.auth.transport import requests as google_requests
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import io
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import requests
import asyncio
import re
import pydantic
from bson import ObjectId

# Fix MongoDB ObjectId JSON serialization for newer Pydantic versions
try:
    pydantic.json.ENCODERS_BY_TYPE[ObjectId] = str
except AttributeError:
    pass

# Import new middleware and services
from middleware.logging_middleware import RequestLoggingMiddleware, setup_structured_logging
from middleware.rate_limit import RateLimitMiddleware
from middleware.metrics import MetricsMiddleware, metrics_endpoint, RESUME_UPLOADS, RESUME_ANALYSIS, JOB_MATCHES, BULK_MATCHES, MATCH_SCORE_DISTRIBUTION
from utils.pdf_extractor import pdf_extractor
from utils.docx_extractor import extract_docx
from utils.pdf_generator import generate_resume_pdf
from services.version_control import ResumeVersionControl
from services.matching_algorithm import job_matcher
from services.alignment_engine import alignment_engine
from services.resume_insights import resume_insights
from services.analytics_tracker import create_analytics_tracker
from services.cache_service import cache_service
from services.ats_engine import ats_engine
from services.resume_parser import resume_parser
from services.career_advisor import career_advisor
from services.learning_roadmap import learning_roadmap_generator
from services.mock_interview import mock_interviewer

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Setup structured logging
setup_structured_logging()
logger = logging.getLogger(__name__)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET')
if not JWT_SECRET:
    raise RuntimeError("JWT_SECRET environment variable is required")
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 7

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
JSEARCH_API_KEY = os.environ.get('JSEARCH_API_KEY')
SENDGRID_API_KEY = os.environ.get('SENDGRID_API_KEY')
REDIS_URL = os.environ.get('REDIS_URL', 'redis://localhost:6379/0')

# Initialize services
version_control = ResumeVersionControl(db)
analytics_tracker = create_analytics_tracker(db)

app = FastAPI(title="Resume Alignment Platform", version="3.0.0", description="AI-powered resume and job alignment platform")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class GoogleLoginRequest(BaseModel):
    credential: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TokenResponse(BaseModel):
    token: str
    user: User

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
    parsed_name: Optional[str] = None
    contact: Optional[Dict[str, str]] = None
    experience_entries: Optional[List[Dict[str, Any]]] = None
    projects: Optional[List[Dict[str, Any]]] = None
    achievements: Optional[List[str]] = None
    ats_score: Optional[Dict[str, Any]] = None

class JobAlignment(BaseModel):
    """Job alignment analysis result - replaces ATS scoring"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    resume_id: str
    job_data: Dict[str, Any]
    skill_coverage: Dict[str, Any]
    experience_evaluation: Dict[str, Any]
    role_fit_summary: Dict[str, Any]
    alignment_assessment: Dict[str, Any]
    actionable_insights: List[Dict[str, Any]]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# --- New Models for Career Advisor, Roadmap, Mock Interview ---

class CareerChatMessage(BaseModel):
    message: str

class CareerConversation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str = "New Conversation"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CareerConversationWithMessages(CareerConversation):
    messages: List[Dict[str, Any]] = []

class RoadmapGenerateRequest(BaseModel):
    target_role: str
    additional_context: Optional[str] = None

class RoadmapProgressUpdate(BaseModel):
    skill_name: str
    completed: bool = True

class InterviewStartRequest(BaseModel):
    interview_type: str
    difficulty: str = "medium"
    company: Optional[str] = None
    job_description: Optional[str] = None
    resume_id: Optional[str] = None

class InterviewAnswerRequest(BaseModel):
    question_id: str
    answer: str

async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    password_hash = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt())
    
    user = User(email=user_data.email, name=user_data.name)
    user_dict = user.model_dump()
    user_dict['password_hash'] = password_hash.decode('utf-8')
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    token_payload = {
        'user_id': user.id,
        'email': user.email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    token = jwt.encode(token_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    return TokenResponse(token=token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_dict = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_dict:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not bcrypt.checkpw(credentials.password.encode('utf-8'), user_dict['password_hash'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if isinstance(user_dict['created_at'], str):
        user_dict['created_at'] = datetime.fromisoformat(user_dict['created_at'])
    
    user = User(**user_dict)
    
    token_payload = {
        'user_id': user.id,
        'email': user.email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    token = jwt.encode(token_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    return TokenResponse(token=token, user=user)

@api_router.get("/auth/me", response_model=User)
async def get_current_user(current_user: User = Depends(verify_token)):
    return current_user

@api_router.post("/auth/google", response_model=TokenResponse)
async def google_login(request: GoogleLoginRequest):
    try:
        client_id = os.environ.get('GOOGLE_CLIENT_ID', '')
        idinfo = google_id_token.verify_firebase_token(
            request.credential,
            google_requests.Request(),
            audience=client_id
        )
    except Exception:
        try:
            idinfo = google_id_token.verify_oauth2_token(
                request.credential,
                google_requests.Request(),
                client_id
            )
        except Exception:
            raise HTTPException(status_code=401, detail="Invalid Google credential")
    
    google_email = idinfo.get('email')
    google_name = idinfo.get('name', '')
    google_picture = idinfo.get('picture', '')
    
    if not google_email:
        raise HTTPException(status_code=400, detail="No email in Google token")
    
    user_dict = await db.users.find_one({"email": google_email}, {"_id": 0})
    
    if user_dict:
        if isinstance(user_dict.get('created_at'), str):
            user_dict['created_at'] = datetime.fromisoformat(user_dict['created_at'])
        user = User(**user_dict)
    else:
        user = User(email=google_email, name=google_name)
        user_dict = user.model_dump()
        user_dict['password_hash'] = bcrypt.hashpw(str(uuid.uuid4()).encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        user_dict['auth_provider'] = 'google'
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        await db.users.insert_one(user_dict)
    
    token_payload = {
        'user_id': user.id,
        'email': user.email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    token = jwt.encode(token_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    return TokenResponse(token=token, user=user)

@api_router.post("/resumes/upload", response_model=Resume)
async def upload_resume(file: UploadFile = File(...), current_user: User = Depends(verify_token)):
    is_pdf = file.filename.endswith('.pdf')
    is_docx = file.filename.endswith('.docx')
    
    if not is_pdf and not is_docx:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
    
    # Check if resume with same filename already exists
    existing_resume = await db.resumes.find_one(
        {"user_id": current_user.id, "filename": file.filename},
        {"_id": 0}
    )
    
    if existing_resume:
        raise HTTPException(
            status_code=409,
            detail={
                "message": "A resume with this filename already exists",
                "existing_resume_id": existing_resume['id'],
                "filename": file.filename
            }
        )
    
    contents = await file.read()
    
    try:
        if is_docx:
            extraction_result = extract_docx(contents)
            text = extraction_result['text']
        else:
            extraction_result = pdf_extractor.extract_text_hybrid(contents)
            text = extraction_result['text']
        
        if not text or len(text) < 50:
            RESUME_UPLOADS.labels(status='failed').inc()
            raise HTTPException(
                status_code=400,
                detail=f"Failed to extract meaningful text from file. "
                       f"Quality score: {extraction_result.get('quality_score', 0)}"
            )
        
        logger.info(
            f"File extracted successfully: {len(text)} chars, "
            f"method: {extraction_result.get('extraction_method', 'unknown')}, "
            f"quality: {extraction_result.get('quality_score', 0)}"
        )
        
        resume = Resume(
            user_id=current_user.id,
            filename=file.filename,
            raw_text=text,
            extraction_metadata=extraction_result
        )
        
        resume_dict = resume.model_dump()
        resume_dict['upload_date'] = resume_dict['upload_date'].isoformat()
        
        await db.resumes.insert_one(resume_dict)
        
        # Create initial version
        await version_control.create_version(
            resume_id=resume.id,
            user_id=current_user.id,
            filename=file.filename,
            raw_text=text,
            analysis_data=None
        )
        
        RESUME_UPLOADS.labels(status='success').inc()
        
        return resume
        
    except HTTPException:
        raise
    except Exception as e:
        RESUME_UPLOADS.labels(status='failed').inc()
        logger.error(f"Resume upload failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=400, detail=f"Failed to parse PDF: {str(e)}")

@api_router.post("/resumes/replace/{resume_id}")
async def replace_resume(resume_id: str, file: UploadFile = File(...), current_user: User = Depends(verify_token)):
    """Replace an existing resume"""
    if not file.filename.endswith('.pdf') and not file.filename.endswith('.docx'):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
    
    # Check if the resume to replace exists
    existing = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not existing:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    contents = await file.read()
    
    try:
        if file.filename.endswith('.docx'):
            extraction_result = extract_docx(contents)
        else:
            extraction_result = pdf_extractor.extract_text_hybrid(contents)
        text = extraction_result['text']
        
        if not text or len(text) < 50:
            raise HTTPException(status_code=400, detail="Failed to extract text from file")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {str(e)}")
    
    # Delete the old resume
    await db.resumes.delete_one({"id": resume_id})
    
    # Create new resume with same filename
    resume = Resume(
        user_id=current_user.id,
        filename=file.filename,
        raw_text=text
    )
    
    resume_dict = resume.model_dump()
    resume_dict['upload_date'] = resume_dict['upload_date'].isoformat()
    
    await db.resumes.insert_one(resume_dict)
    
    return resume

@api_router.delete("/resumes/{resume_id}")
async def delete_resume(resume_id: str, current_user: User = Depends(verify_token)):
    """Delete a resume and all associated data"""
    result = await db.resumes.delete_one({"id": resume_id, "user_id": current_user.id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    # Clean up all associated collections
    await db.job_alignments.delete_many({"resume_id": resume_id, "user_id": current_user.id})
    await db.resume_versions.delete_many({"resume_id": resume_id, "user_id": current_user.id})
    
    return {"message": "Resume deleted successfully", "id": resume_id}

@api_router.post("/resumes/{resume_id}/analyze", response_model=ResumeAnalysis)
async def analyze_resume(resume_id: str, current_user: User = Depends(verify_token)):
    resume_dict = await db.resumes.find_one({"id": resume_id, "user_id": current_user.id}, {"_id": 0})
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    raw_text = resume_dict['raw_text']
    
    try:
        # Rule-based parsing first
        parsed = resume_parser.parse(raw_text)
        
        # Check if API key is configured
        if not EMERGENT_LLM_KEY or EMERGENT_LLM_KEY == "your-emergent-llm-key-here":
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "API key not configured",
                    "message": "EMERGENT_LLM_KEY is not set. Please configure your API key in the .env file.",
                    "code": "MISSING_API_KEY"
                }
            )
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"resume_analysis_{resume_id}",
            system_message="You are an expert resume analyzer. Extract structured information from resumes."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Analyze this resume and extract the following information in JSON format:
        - technical_skills: list of technical skills
        - soft_skills: list of soft skills
        - certifications: list of certifications
        - tools_and_frameworks: list of tools and frameworks
        - years_of_experience: estimated years of professional experience (number)
        - education: list of education entries with 'degree' and 'institution'
        - domain_expertise: list of domain areas
        - summary: brief professional summary (2-3 sentences)
        - experience_entries: list of work experience entries, each with 'title', 'company', 'dates', 'bullets' (list of achievement strings)
        - projects: list of project entries, each with 'name', 'description', 'technologies' (list of strings)
        - achievements: list of quantified achievement strings
        
        Resume text:
        {raw_text}
        
        Return ONLY valid JSON, no markdown or explanations."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        analysis_data = json.loads(response)
        
        # Merge rule-based parsing with LLM results
        analysis_data['parsed_name'] = parsed.name
        analysis_data['contact'] = {
            'email': parsed.email,
            'phone': parsed.phone,
            'linkedin': parsed.linkedin,
            'github': parsed.github,
            'location': parsed.location
        }
        
        # Use rule-based data to fill gaps
        if not analysis_data.get('experience_entries') and parsed.experience_entries:
            analysis_data['experience_entries'] = parsed.experience_entries
        if not analysis_data.get('projects') and parsed.projects:
            analysis_data['projects'] = parsed.projects
        if not analysis_data.get('achievements') and parsed.achievements:
            analysis_data['achievements'] = parsed.achievements
        
        # Run ATS scoring
        ats_score = ats_engine.analyze(raw_text, analysis_data)
        analysis_data['ats_score'] = {
            'overall': ats_score.overall,
            'job_match': ats_score.job_match,
            'writing_quality': ats_score.writing_quality,
            'design_structure': ats_score.design_structure,
            'details': ats_score.details
        }
        
        # Generate communication insights
        communication_insights = resume_insights.analyze_resume_communication(raw_text, analysis_data)
        analysis_data['communication_insights'] = communication_insights
        
        analysis = ResumeAnalysis(**analysis_data)
        
        await db.resumes.update_one(
            {"id": resume_id},
            {"$set": {"analysis_data": analysis.model_dump()}}
        )
        
        # Update version with analysis
        current_version = resume_dict.get('current_version', 1)
        await db.resume_versions.update_one(
            {"resume_id": resume_id, "version_number": current_version},
            {"$set": {"analysis_data": analysis.model_dump()}}
        )
        
        # Record metrics and analytics
        RESUME_ANALYSIS.labels(status='success').inc()
        await analytics_tracker.track_event('resume_analyzed', current_user.id, {'resume_id': resume_id})
        
        # Cache the parsed resume
        await cache_service.set_cached_resume_parse(resume_id, analysis.model_dump())
        
        return analysis
        
    except json.JSONDecodeError as e:
        RESUME_ANALYSIS.labels(status='failed').inc()
        logger.error(f"Failed to parse AI response: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Invalid AI response",
                "message": "Failed to parse AI response. Please try again.",
                "code": "PARSE_ERROR"
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        RESUME_ANALYSIS.labels(status='failed').inc()
        logger.error(f"Resume analysis failed: {str(e)}", exc_info=True)
        
        # Check for common API errors
        error_message = str(e).lower()
        
        if "insufficient" in error_message or "quota" in error_message or "credit" in error_message:
            raise HTTPException(
                status_code=402,
                detail={
                    "error": "Insufficient credits",
                    "message": "You have run out of API credits. Please top up your Emergent account or add credits to continue using AI features.",
                    "code": "INSUFFICIENT_CREDITS"
                }
            )
        elif "authentication" in error_message or "unauthorized" in error_message or "invalid" in error_message:
            raise HTTPException(
                status_code=401,
                detail={
                    "error": "Authentication failed",
                    "message": "Invalid API key. Please check your EMERGENT_LLM_KEY in the .env file.",
                    "code": "INVALID_API_KEY"
                }
            )
        elif "rate limit" in error_message or "too many requests" in error_message:
            raise HTTPException(
                status_code=429,
                detail={
                    "error": "Rate limit exceeded",
                    "message": "Too many requests. Please wait a moment and try again.",
                    "code": "RATE_LIMIT_EXCEEDED"
                }
            )
        else:
            raise HTTPException(
                status_code=500,
                detail={
                    "error": "Analysis failed",
                    "message": f"Resume analysis failed: {str(e)}",
                    "code": "ANALYSIS_ERROR"
                }
            )

def normalize_text(text: str) -> str:
    """Normalize text for keyword extraction"""
    import re
    text = text.lower()
    text = re.sub(r'[^\w\s]', ' ', text)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def extract_keywords(text: str) -> dict:
    """Extract keywords from text with frequency count"""
    normalized = normalize_text(text)
    words = normalized.split(' ')
    
    # Common stop words to filter out
    stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 
                  'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had', 
                  'do', 'does', 'did', 'will', 'would', 'should', 'could', 'may', 'might', 'must', 
                  'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 
                  'what', 'which', 'who', 'when', 'where', 'why', 'how'}
    
    filtered = [w for w in words if len(w) > 2 and w not in stop_words]
    
    # Count frequency
    freq = {}
    for w in filtered:
        freq[w] = freq.get(w, 0) + 1
    
    return freq

@api_router.get("/resumes", response_model=List[Resume])
async def get_resumes(current_user: User = Depends(verify_token)):
    resumes = await db.resumes.find({"user_id": current_user.id}, {"_id": 0}).to_list(100)
    
    for resume in resumes:
        if isinstance(resume['upload_date'], str):
            resume['upload_date'] = datetime.fromisoformat(resume['upload_date'])
    
    return resumes

@api_router.get("/resumes/{resume_id}", response_model=Resume)
async def get_resume(resume_id: str, current_user: User = Depends(verify_token)):
    resume_dict = await db.resumes.find_one({"id": resume_id, "user_id": current_user.id}, {"_id": 0})
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if isinstance(resume_dict['upload_date'], str):
        resume_dict['upload_date'] = datetime.fromisoformat(resume_dict['upload_date'])
    
    return Resume(**resume_dict)

@api_router.get("/jobs/search")
async def search_jobs(query: str, num_pages: int = 1, current_user: User = Depends(verify_token)):
    if not JSEARCH_API_KEY or JSEARCH_API_KEY == "your-jsearch-api-key-here":
        return {
            "data": [
                {
                    "job_id": "mock_1",
                    "job_title": "Senior Software Engineer",
                    "employer_name": "Tech Corp",
                    "job_description": "Looking for experienced software engineer with Python, React, AWS skills. 5+ years experience required.",
                    "job_required_skills": ["Python", "React", "AWS", "Docker", "PostgreSQL"],
                    "job_city": "San Francisco",
                    "job_country": "US"
                },
                {
                    "job_id": "mock_2",
                    "job_title": "Full Stack Developer",
                    "employer_name": "StartupXYZ",
                    "job_description": "Full stack developer needed for fast-growing startup. Must know Node.js, React, MongoDB.",
                    "job_required_skills": ["Node.js", "React", "MongoDB", "TypeScript", "REST APIs"],
                    "job_city": "Remote",
                    "job_country": "US"
                },
                {
                    "job_id": "mock_3",
                    "job_title": "Data Scientist",
                    "employer_name": "AI Solutions Inc",
                    "job_description": "Data scientist with ML expertise. Python, TensorFlow, scikit-learn required. 3+ years experience.",
                    "job_required_skills": ["Python", "Machine Learning", "TensorFlow", "SQL", "Statistics"],
                    "job_city": "New York",
                    "job_country": "US"
                }
            ]
        }
    
    try:
        url = "https://jsearch.p.rapidapi.com/search"
        headers = {
            "X-RapidAPI-Key": JSEARCH_API_KEY,
            "X-RapidAPI-Host": "jsearch.p.rapidapi.com"
        }
        params = {
            "query": query,
            "num_pages": num_pages
        }
        response = requests.get(url, headers=headers, params=params, timeout=10)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch jobs: {str(e)}")

class JobMatchRequest(BaseModel):
    job_id: str
    job_title: str
    employer_name: str
    job_description: str
    job_required_skills: List[str] = []
    job_city: Optional[str] = None
    job_country: Optional[str] = None

@api_router.post("/jobs/align")
async def align_job(resume_id: str, job_data: JobMatchRequest, current_user: User = Depends(verify_token)):
    """
    Analyze alignment between resume and job posting.
    Provides transparent, explanatory analysis instead of arbitrary scores.
    """
    resume_dict = await db.resumes.find_one({"id": resume_id, "user_id": current_user.id}, {"_id": 0})
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if not resume_dict.get('analysis_data'):
        raise HTTPException(status_code=400, detail="Resume not analyzed yet. Please analyze first.")
    
    try:
        analysis = resume_dict['analysis_data']
        job_data_dict = job_data.model_dump()
        
        # Check cache first
        cached = await cache_service.get_cached_similarity(resume_id, job_data_dict.get('job_id', ''))
        if cached:
            return cached
        
        # Use alignment engine for transparent analysis
        alignment_result = alignment_engine.analyze_alignment(
            resume_analysis=analysis,
            job_data=job_data_dict,
            resume_text=resume_dict['raw_text']
        )
        
        # Create alignment record
        job_alignment = JobAlignment(
            user_id=current_user.id,
            resume_id=resume_id,
            job_data=job_data_dict,
            skill_coverage=alignment_result['skill_coverage'],
            experience_evaluation=alignment_result['experience_evaluation'],
            role_fit_summary=alignment_result['role_fit_summary'],
            alignment_assessment=alignment_result['alignment_assessment'],
            actionable_insights=alignment_result['actionable_insights']
        )
        
        alignment_dict = job_alignment.model_dump()
        alignment_dict['created_at'] = alignment_dict['created_at'].isoformat()
        
        await db.job_alignments.insert_one(alignment_dict)
        
        # Record metrics and analytics
        JOB_MATCHES.labels(status='success').inc()
        await analytics_tracker.track_job_matched(
            current_user.id,
            resume_id,
            job_data_dict.get('job_id', ''),
            job_data_dict.get('job_title', '')
        )
        
        # Cache the result
        await cache_service.set_cached_similarity(resume_id, job_data_dict.get('job_id', ''), alignment_dict)
        
        # Return the clean alignment result without database artifacts
        return {
            'id': job_alignment.id,
            'user_id': job_alignment.user_id,
            'resume_id': job_alignment.resume_id,
            'job_data': job_alignment.job_data,
            'skill_coverage': job_alignment.skill_coverage,
            'experience_evaluation': job_alignment.experience_evaluation,
            'role_fit_summary': job_alignment.role_fit_summary,
            'alignment_assessment': job_alignment.alignment_assessment,
            'actionable_insights': job_alignment.actionable_insights,
            'created_at': job_alignment.created_at.isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        JOB_MATCHES.labels(status='failed').inc()
        logger.error(f"Job alignment failed: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Alignment analysis failed",
                "message": f"Failed to analyze job alignment: {str(e)}",
                "code": "ALIGNMENT_ERROR"
            }
        )

# Legacy endpoint for backward compatibility - redirects to new alignment API
@api_router.post("/jobs/match")
async def match_job(resume_id: str, job_data: JobMatchRequest, current_user: User = Depends(verify_token)):
    """Legacy endpoint - uses new alignment engine internally"""
    resume_dict = await db.resumes.find_one({"id": resume_id, "user_id": current_user.id}, {"_id": 0})
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if not resume_dict.get('analysis_data'):
        raise HTTPException(status_code=400, detail="Resume not analyzed yet. Please analyze first.")
    
    try:
        analysis = resume_dict['analysis_data']
        job_data_dict = job_data.model_dump()
        
        # Use alignment engine
        alignment_result = alignment_engine.analyze_alignment(
            resume_analysis=analysis,
            job_data=job_data_dict,
            resume_text=resume_dict['raw_text']
        )
        
        # Extract skill info for legacy response format
        skill_coverage = alignment_result['skill_coverage']
        matched_skills = [s['skill'] for s in skill_coverage.get('matched_skills', [])]
        skill_gaps = [s['skill'] for s in skill_coverage.get('missing_critical', [])]
        
        # Convert to legacy format
        legacy_response = {
            'id': str(uuid.uuid4()),
            'user_id': current_user.id,
            'resume_id': resume_id,
            'job_data': job_data_dict,
            'match_score': skill_coverage['match_count'] / max(skill_coverage['match_count'] + skill_coverage['gap_count'], 1) * 100,
            'skill_gaps': skill_gaps,
            'matched_skills': matched_skills,
            'recommendations': [i['insight'] for i in alignment_result['actionable_insights'][:5]],
            'alignment_assessment': alignment_result['alignment_assessment'],
            'skill_coverage': skill_coverage,
            'experience_evaluation': alignment_result['experience_evaluation'],
            'role_fit_summary': alignment_result['role_fit_summary'],
            'created_at': datetime.now(timezone.utc).isoformat()
        }
        
        # Store in database
        await db.job_alignments.insert_one(legacy_response.copy())
        
        # Record metrics
        JOB_MATCHES.labels(status='success').inc()
        await analytics_tracker.track_job_matched(
            current_user.id,
            resume_id,
            job_data_dict.get('job_id', ''),
            job_data_dict.get('job_title', '')
        )
        
        return legacy_response
        
    except HTTPException:
        raise
    except Exception as e:
        JOB_MATCHES.labels(status='failed').inc()
        logger.error(f"Job matching failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Job matching failed: {str(e)}")

@api_router.get("/matches/{resume_id}")
async def get_matches(resume_id: str, current_user: User = Depends(verify_token)):
    matches = await db.job_alignments.find(
        {"resume_id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    for match in matches:
        if isinstance(match['created_at'], str):
            match['created_at'] = datetime.fromisoformat(match['created_at'])
    
    return matches

# ==================== VERSION CONTROL ENDPOINTS ====================

@api_router.get("/resumes/{resume_id}/versions")
async def get_resume_versions(resume_id: str, current_user: User = Depends(verify_token)):
    """Get all versions of a resume"""
    versions = await version_control.get_version_history(resume_id, current_user.id)
    clean_versions = []
    for v in versions:
        v.pop("_id", None)
        clean_versions.append(v)
    return {"versions": clean_versions, "count": len(clean_versions)}

@api_router.get("/resumes/versions/{version_id}")
async def get_resume_version(version_id: str, current_user: User = Depends(verify_token)):
    """Get a specific version"""
    version = await version_control.get_version(version_id, current_user.id)
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
    version.pop("_id", None)
    return version

@api_router.post("/resumes/versions/compare")
async def compare_resume_versions(
    version1_id: str,
    version2_id: str,
    current_user: User = Depends(verify_token)
):
    """Compare two resume versions"""
    comparison = await version_control.compare_versions(
        version1_id,
        version2_id,
        current_user.id
    )
    
    if not comparison:
        raise HTTPException(status_code=404, detail="One or both versions not found")
    
    return comparison

@api_router.post("/resumes/{resume_id}/update")
async def update_resume_version(
    resume_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(verify_token)
):
    """Upload a new version of an existing resume"""
    
    if not file.filename.endswith('.pdf') and not file.filename.endswith('.docx'):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
    
    # Check if resume exists
    existing_resume = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not existing_resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    contents = await file.read()
    
    try:
        if file.filename.endswith('.docx'):
            extraction_result = extract_docx(contents)
        else:
            extraction_result = pdf_extractor.extract_text_hybrid(contents)
        text = extraction_result['text']
        
        if not text or len(text) < 50:
            raise HTTPException(
                status_code=400,
                detail="Failed to extract meaningful text from file"
            )
        
        # Update resume
        current_version = existing_resume.get('current_version', 1) + 1
        
        await db.resumes.update_one(
            {"id": resume_id},
            {
                "$set": {
                    "raw_text": text,
                    "filename": file.filename,
                    "upload_date": datetime.now(timezone.utc).isoformat(),
                    "current_version": current_version,
                    "extraction_metadata": extraction_result,
                    "analysis_data": None  # Reset analysis for new version
                }
            }
        )
        
        # Create new version
        await version_control.create_version(
            resume_id=resume_id,
            user_id=current_user.id,
            filename=file.filename,
            raw_text=text,
            analysis_data=None
        )
        
        # Get updated resume
        updated_resume = await db.resumes.find_one(
            {"id": resume_id},
            {"_id": 0}
        )
        
        if isinstance(updated_resume['upload_date'], str):
            updated_resume['upload_date'] = datetime.fromisoformat(updated_resume['upload_date'])
        
        return Resume(**updated_resume)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Resume update failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=400, detail=f"Failed to update resume: {str(e)}")

# ==================== BULK MATCHING ENDPOINTS ====================

class BulkMatchRequest(BaseModel):
    resume_id: str
    job_query: str
    num_jobs: int = Field(default=20, le=50)  # Max 50 jobs

@api_router.post("/jobs/bulk-match")
async def bulk_match_jobs(
    request: BulkMatchRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(verify_token)
):
    """Match a resume against multiple jobs at once"""
    
    # Verify resume exists
    resume_dict = await db.resumes.find_one(
        {"id": request.resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if not resume_dict.get('analysis_data'):
        raise HTTPException(
            status_code=400,
            detail="Resume must be analyzed before bulk matching"
        )
    
    try:
        # Search for jobs
        jobs_response = await search_jobs_internal(request.job_query, request.num_jobs // 10)
        jobs = jobs_response.get('data', [])
        
        if not jobs:
            raise HTTPException(status_code=404, detail="No jobs found for query")
        
        # Limit to requested number
        jobs = jobs[:request.num_jobs]
        
        # Create bulk match session
        session_id = str(uuid.uuid4())
        session_doc = {
            'id': session_id,
            'user_id': current_user.id,
            'resume_id': request.resume_id,
            'total_jobs': len(jobs),
            'status': 'processing',
            'matches': [],
            'top_matches': [],
            'created_at': datetime.now(timezone.utc).isoformat()
        }
        
        await db.bulk_match_sessions.insert_one(session_doc)
        
        # Process matches in background
        background_tasks.add_task(
            process_bulk_matches,
            session_id,
            request.resume_id,
            current_user.id,
            resume_dict,
            jobs
        )
        
        BULK_MATCHES.labels(status='started').inc()
        
        return {
            "session_id": session_id,
            "status": "processing",
            "total_jobs": len(jobs),
            "message": "Bulk matching started. Use session_id to check progress."
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Bulk match failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Bulk matching failed: {str(e)}")

@api_router.get("/jobs/bulk-match/{session_id}")
async def get_bulk_match_status(session_id: str, current_user: User = Depends(verify_token)):
    """Get bulk match session status and results"""
    
    session = await db.bulk_match_sessions.find_one(
        {"id": session_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    return session

async def process_bulk_matches(
    session_id: str,
    resume_id: str,
    user_id: str,
    resume_dict: Dict,
    jobs: List[Dict]
):
    """Background task to process bulk matches using alignment engine"""
    
    try:
        analysis = resume_dict['analysis_data']
        matches = []
        
        for job in jobs:
            try:
                # Use alignment engine for transparent analysis
                alignment_result = alignment_engine.analyze_alignment(
                    resume_analysis=analysis,
                    job_data=job,
                    resume_text=resume_dict['raw_text']
                )
                
                # Calculate a simple alignment score for sorting
                skill_coverage = alignment_result['skill_coverage']
                match_count = skill_coverage.get('match_count', 0)
                gap_count = skill_coverage.get('gap_count', 0)
                alignment_score = (match_count / max(match_count + gap_count, 1)) * 100
                
                # Create alignment record
                job_alignment = {
                    'id': str(uuid.uuid4()),
                    'user_id': user_id,
                    'resume_id': resume_id,
                    'job_data': job,
                    'match_score': alignment_score,  # For backward compatibility
                    'skill_coverage': skill_coverage,
                    'experience_evaluation': alignment_result['experience_evaluation'],
                    'role_fit_summary': alignment_result['role_fit_summary'],
                    'alignment_assessment': alignment_result['alignment_assessment'],
                    'actionable_insights': alignment_result['actionable_insights'],
                    'created_at': datetime.now(timezone.utc).isoformat()
                }
                
                # Save alignment
                await db.job_alignments.insert_one(job_alignment)
                matches.append(job_alignment['id'])
                
                # Record metric
                MATCH_SCORE_DISTRIBUTION.observe(alignment_score)
                
            except Exception as e:
                logger.error(f"Failed to align job {job.get('job_id')}: {str(e)}")
                continue
        
        # Sort alignments by score and get top 5
        all_alignments = await db.job_alignments.find(
            {"id": {"$in": matches}},
            {"_id": 0}
        ).sort("match_score", -1).to_list(100)
        
        top_matches = []
        for alignment in all_alignments[:5]:
            assessment = alignment.get('alignment_assessment', {})
            top_matches.append({
                'job_title': alignment['job_data'].get('job_title'),
                'employer': alignment['job_data'].get('employer_name'),
                'alignment': assessment.get('assessment', 'Unknown'),
                'confidence': assessment.get('confidence', 'moderate'),
                'match_id': alignment['id']
            })
        
        # Update session
        await db.bulk_match_sessions.update_one(
            {"id": session_id},
            {
                "$set": {
                    "status": "completed",
                    "matches": matches,
                    "top_matches": top_matches
                }
            }
        )
        
        BULK_MATCHES.labels(status='completed').inc()
        JOB_MATCHES.labels(status='success').inc()
        
        logger.info(f"Bulk match completed: {len(matches)} matches for session {session_id}")
        
    except Exception as e:
        logger.error(f"Bulk match processing failed: {str(e)}", exc_info=True)
        await db.bulk_match_sessions.update_one(
            {"id": session_id},
            {"$set": {"status": "failed", "error": str(e)}}
        )
        BULK_MATCHES.labels(status='failed').inc()

async def search_jobs_internal(query: str, num_pages: int = 1):
    """Internal job search function"""
    if not JSEARCH_API_KEY or JSEARCH_API_KEY == "your-jsearch-api-key-here":
        return {
            "data": [
                {
                    "job_id": f"mock_{i}",
                    "job_title": ["Senior Software Engineer", "Full Stack Developer", "Data Scientist", "DevOps Engineer", "Product Manager"][i % 5],
                    "employer_name": f"Tech Company {i}",
                    "job_description": f"Looking for experienced professional with relevant skills. {i*2}+ years experience required.",
                    "job_required_skills": ["Python", "React", "AWS", "Docker", "PostgreSQL", "Kubernetes", "TypeScript"],
                    "job_city": ["San Francisco", "Remote", "New York", "Seattle", "Austin"][i % 5],
                    "job_country": "US"
                }
                for i in range(20)
            ]
        }
    
    try:
        url = "https://jsearch.p.rapidapi.com/search"
        headers = {
            "X-RapidAPI-Key": JSEARCH_API_KEY,
            "X-RapidAPI-Host": "jsearch.p.rapidapi.com"
        }
        params = {
            "query": query,
            "num_pages": num_pages
        }
        response = requests.get(url, headers=headers, params=params, timeout=10)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logger.error(f"Job search failed: {str(e)}")
        return {"data": []}

# ==================== PROFILE MANAGEMENT ENDPOINTS ====================

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

class PasswordReset(BaseModel):
    email: EmailStr

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

@api_router.get("/auth/profile", response_model=User)
async def get_profile(current_user: User = Depends(verify_token)):
    """Get current user profile"""
    return current_user

@api_router.put("/auth/profile", response_model=User)
async def update_profile(profile: ProfileUpdate, current_user: User = Depends(verify_token)):
    """Update user profile"""
    update_data = {}
    
    if profile.name is not None:
        update_data['name'] = profile.name
    
    if profile.email is not None and profile.email != current_user.email:
        existing = await db.users.find_one({"email": profile.email}, {"_id": 0})
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        update_data['email'] = profile.email
    
    if not update_data:
        return current_user
    
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": update_data}
    )
    
    updated_user = await db.users.find_one({"id": current_user.id}, {"_id": 0})
    return User(**updated_user)

@api_router.post("/auth/change-password")
async def change_password(password_data: PasswordChange, current_user: User = Depends(verify_token)):
    """Change user password"""
    user_dict = await db.users.find_one({"id": current_user.id}, {"_id": 0})
    
    if not bcrypt.checkpw(password_data.current_password.encode('utf-8'), user_dict['password_hash'].encode('utf-8')):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    
    password_hash = bcrypt.hashpw(password_data.new_password.encode('utf-8'), bcrypt.gensalt())
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": {"password_hash": password_hash.decode('utf-8')}}
    )
    
    return {"message": "Password changed successfully"}

@api_router.post("/auth/forgot-password")
async def forgot_password(data: PasswordReset):
    """Request password reset - sends reset token (simulated)"""
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    
    # Always return success to prevent email enumeration
    if user:
        reset_token = str(uuid.uuid4())
        await db.users.update_one(
            {"email": data.email},
            {"$set": {
                "reset_token": reset_token,
                "reset_token_expires": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
            }}
        )
        logger.info(f"Password reset requested for {data.email}")
    
    return {"message": "If the email exists, a reset link has been sent."}

@api_router.post("/auth/reset-password")
async def reset_password(data: PasswordResetConfirm):
    """Reset password with token"""
    user = await db.users.find_one({"reset_token": data.token}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    expires = user.get('reset_token_expires')
    if expires:
        if isinstance(expires, str):
            expires = datetime.fromisoformat(expires)
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > expires:
            raise HTTPException(status_code=400, detail="Reset token has expired")
    
    password_hash = bcrypt.hashpw(data.new_password.encode('utf-8'), bcrypt.gensalt())
    await db.users.update_one(
        {"reset_token": data.token},
        {"$set": {"password_hash": password_hash.decode('utf-8')}, "$unset": {"reset_token": "", "reset_token_expires": ""}}
    )
    
    return {"message": "Password reset successful"}

# ==================== EXPORT ENDPOINTS ====================

@api_router.post("/resumes/{resume_id}/export/report")
async def export_analysis_report(resume_id: str, current_user: User = Depends(verify_token)):
    """Export resume analysis as JSON report"""
    resume_dict = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if not resume_dict.get('analysis_data'):
        raise HTTPException(status_code=400, detail="Resume not analyzed yet")
    
    report = {
        "report_type": "Resume Analysis Report",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "resume": {
            "filename": resume_dict['filename'],
            "upload_date": resume_dict['upload_date'].isoformat() if isinstance(resume_dict['upload_date'], datetime) else resume_dict['upload_date'],
            "version": resume_dict.get('current_version', 1)
        },
        "analysis": resume_dict['analysis_data']
    }
    
    await analytics_tracker.track_event('report_exported', current_user.id, {'resume_id': resume_id})
    
    return report

# ==================== SKILL GAP ANALYSIS ENDPOINTS ====================

@api_router.post("/resumes/{resume_id}/skill-gap")
async def analyze_skill_gap(resume_id: str, job_data: JobMatchRequest, current_user: User = Depends(verify_token)):
    """Analyze skill gaps between resume and job description"""
    resume_dict = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if not resume_dict.get('analysis_data'):
        raise HTTPException(status_code=400, detail="Resume not analyzed yet")
    
    analysis = resume_dict['analysis_data']
    job_data_dict = job_data.model_dump()
    
    # Get all skills from resume
    resume_skills = set()
    for skill in analysis.get('technical_skills', []):
        resume_skills.add(skill.lower().strip())
    for tool in analysis.get('tools_and_frameworks', []):
        resume_skills.add(tool.lower().strip())
    for cert in analysis.get('certifications', []):
        resume_skills.add(cert.lower().strip())
    
    # Get required skills from job
    job_skills = set()
    for skill in job_data_dict.get('job_required_skills', []):
        job_skills.add(skill.lower().strip())
    
    # Extract skills from job description
    job_desc = job_data_dict.get('job_description', '').lower()
    common_tech = ['python', 'javascript', 'typescript', 'react', 'node', 'aws', 'docker', 'kubernetes',
                   'sql', 'mongodb', 'postgresql', 'redis', 'java', 'go', 'rust', 'c++', 'swift',
                   'angular', 'vue', 'next', 'express', 'fastapi', 'django', 'flask', 'spring',
                   'git', 'ci/cd', 'terraform', 'ansible', 'linux', 'azure', 'gcp', 'machine learning',
                   'deep learning', 'tensorflow', 'pytorch', 'nlp', 'data science', 'analytics']
    for tech in common_tech:
        if tech in job_desc:
            job_skills.add(tech)
    
    # Calculate gaps
    matched_skills = resume_skills.intersection(job_skills)
    missing_skills = job_skills.difference(resume_skills)
    
    # Generate learning roadmap
    learning_roadmap = []
    skill_resources = {
        'python': {'courses': ['Python for Everybody', 'Automate the Boring Stuff'], 'difficulty': 'beginner'},
        'javascript': {'courses': ['JavaScript: The Complete Guide'], 'difficulty': 'beginner'},
        'typescript': {'courses': ['Understanding TypeScript'], 'difficulty': 'intermediate'},
        'react': {'courses': ['The Complete React Guide'], 'difficulty': 'intermediate'},
        'node': {'courses': ['Node.js Bootcamp'], 'difficulty': 'intermediate'},
        'aws': {'courses': ['AWS Cloud Practitioner'], 'difficulty': 'intermediate'},
        'docker': {'courses': ['Docker for Beginners'], 'difficulty': 'intermediate'},
        'kubernetes': {'courses': ['Kubernetes for Beginners'], 'difficulty': 'advanced'},
        'sql': {'courses': ['SQL Bootcamp'], 'difficulty': 'beginner'},
        'mongodb': {'courses': ['MongoDB University'], 'difficulty': 'intermediate'},
        'machine learning': {'courses': ['ML Coursera by Andrew Ng'], 'difficulty': 'advanced'},
        'deep learning': {'courses': ['Deep Learning Specialization'], 'difficulty': 'advanced'},
        'data science': {'courses': ['Data Science Bootcamp'], 'difficulty': 'intermediate'},
    }
    
    for skill in sorted(missing_skills):
        resource = skill_resources.get(skill, {
            'courses': [f'Online courses for {skill.title()}'],
            'difficulty': 'intermediate'
        })
        learning_roadmap.append({
            'skill': skill.title(),
            'priority': 'high' if skill in [s.lower() for s in job_data_dict.get('job_required_skills', [])] else 'medium',
            'difficulty': resource['difficulty'],
            'recommended_courses': resource['courses'],
            'estimated_time': '2-4 weeks' if resource['difficulty'] == 'beginner' else '4-8 weeks'
        })
    
    result = {
        'resume_id': resume_id,
        'job_title': job_data_dict.get('job_title', 'Unknown'),
        'total_job_skills': len(job_skills),
        'matched_count': len(matched_skills),
        'missing_count': len(missing_skills),
        'match_percentage': round((len(matched_skills) / max(len(job_skills), 1)) * 100, 1),
        'matched_skills': sorted(list(matched_skills)),
        'missing_skills': sorted(list(missing_skills)),
        'learning_roadmap': learning_roadmap
    }
    
    await analytics_tracker.track_event('skill_gap_analyzed', current_user.id, {'resume_id': resume_id})
    
    return result

# ==================== AI REWRITE ENDPOINTS ====================

class RewriteRequest(BaseModel):
    text: str
    context: Optional[str] = "resume"
    style: Optional[str] = "professional"

@api_router.post("/resumes/{resume_id}/rewrite")
async def rewrite_resume_section(resume_id: str, request: RewriteRequest, current_user: User = Depends(verify_token)):
    """AI-powered resume section rewrite"""
    resume_dict = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if not EMERGENT_LLM_KEY or EMERGENT_LLM_KEY == "your-emergent-llm-key-here":
        raise HTTPException(status_code=400, detail="AI API key not configured")
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"rewrite_{resume_id}_{uuid.uuid4()}",
            system_message="You are an expert resume writer. Rewrite content to be more impactful, professional, and ATS-friendly. Use action verbs and quantifiable achievements where possible."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Rewrite the following {request.context} content for a resume in a {request.style} style.
        
Original text:
{request.text}

Requirements:
1. Keep the same meaning and facts
2. Use strong action verbs
3. Make it concise and impactful
4. Maintain professional tone
5. Use bullet points if appropriate

Return ONLY the rewritten text, no explanations."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        await analytics_tracker.track_event('resume_rewrite', current_user.id, {'resume_id': resume_id, 'context': request.context})
        
        return {"rewritten_text": response, "original_text": request.text}
        
    except Exception as e:
        logger.error(f"Rewrite failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI rewrite failed: {str(e)}")

@api_router.post("/resumes/{resume_id}/optimize-keywords")
async def optimize_keywords(resume_id: str, job_data: JobMatchRequest, current_user: User = Depends(verify_token)):
    """Suggest keywords to optimize resume for a specific job"""
    resume_dict = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if not resume_dict.get('analysis_data'):
        raise HTTPException(status_code=400, detail="Resume not analyzed yet")
    
    analysis = resume_dict['analysis_data']
    job_data_dict = job_data.model_dump()
    
    # Extract keywords from job description
    job_keywords = extract_keywords(job_data_dict.get('job_description', ''))
    
    # Extract keywords from resume
    resume_keywords = extract_keywords(resume_dict.get('raw_text', ''))
    
    # Find missing and low-density keywords
    missing_keywords = []
    suggested_keywords = []
    
    for keyword, freq in sorted(job_keywords.items(), key=lambda x: x[1], reverse=True):
        if freq >= 2:  # Only suggest keywords that appear multiple times in JD
            resume_freq = resume_keywords.get(keyword, 0)
            if resume_freq == 0:
                missing_keywords.append({
                    'keyword': keyword,
                    'frequency_in_jd': freq,
                    'status': 'missing',
                    'suggestion': f'Add "{keyword}" to your resume, especially in skills or experience sections'
                })
            elif resume_freq < 2:
                suggested_keywords.append({
                    'keyword': keyword,
                    'frequency_in_resume': resume_freq,
                    'frequency_in_jd': freq,
                    'status': 'low_density',
                    'suggestion': f'Mention "{keyword}" more frequently (currently {resume_freq} times, job mentions {freq} times)'
                })
    
    # Calculate keyword density
    total_resume_words = len(resume_dict.get('raw_text', '').split())
    keyword_density = {}
    for keyword in list(resume_keywords.keys())[:20]:
        keyword_density[keyword] = {
            'count': resume_keywords[keyword],
            'density': round((resume_keywords[keyword] / max(total_resume_words, 1)) * 100, 2)
        }
    
    result = {
        'resume_id': resume_id,
        'job_title': job_data_dict.get('job_title', 'Unknown'),
        'missing_keywords': missing_keywords[:15],
        'suggested_keywords': suggested_keywords[:15],
        'keyword_density': keyword_density,
        'optimization_score': round(
            (len(set(resume_keywords.keys()) & set(job_keywords.keys())) / max(len(job_keywords), 1)) * 100, 1
        ),
        'total_keywords_in_job': len(job_keywords),
        'total_keywords_in_resume': len(resume_keywords)
    }
    
    await analytics_tracker.track_event('keyword_optimization', current_user.id, {'resume_id': resume_id})
    
    return result

class ATSAnalysisRequest(BaseModel):
    job_description: Optional[str] = None

# ==================== ATS ANALYSIS ENDPOINTS ====================

@api_router.post("/resumes/{resume_id}/ats-analysis")
async def analyze_ats(resume_id: str, request: Optional[ATSAnalysisRequest] = None,
                      current_user: User = Depends(verify_token)):
    """Run detailed ATS analysis on a resume with optional job description matching"""
    resume_dict = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    raw_text = resume_dict.get('raw_text', '')
    analysis_data = resume_dict.get('analysis_data', {})
    
    job_description = request.job_description if request else None
    
    ats_score = ats_engine.analyze(raw_text, analysis_data, job_description)
    
    weak_verbs = ats_engine.get_weak_verbs(raw_text)
    overused = ats_engine.get_overused_words(raw_text)
    
    result = {
        'resume_id': resume_id,
        'ats_score': {
            'overall': ats_score.overall,
            'job_match': ats_score.job_match,
            'writing_quality': ats_score.writing_quality,
            'design_structure': ats_score.design_structure,
        },
        'issues': ats_score.details,
        'weak_verbs': weak_verbs,
        'overused_words': overused
    }
    
    await analytics_tracker.track_event('ats_analyzed', current_user.id, {'resume_id': resume_id})
    
    return result

# ==================== AI SUGGESTIONS ENDPOINTS ====================

@api_router.post("/resumes/{resume_id}/suggestions")
async def get_suggestions(resume_id: str, current_user: User = Depends(verify_token)):
    """Get AI-powered suggestions to improve the resume"""
    resume_dict = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    raw_text = resume_dict.get('raw_text', '')
    
    weak_verbs = ats_engine.get_weak_verbs(raw_text)
    overused = ats_engine.get_overused_words(raw_text)
    
    suggestions = []
    
    for item in weak_verbs:
        suggestions.append({
            'type': 'weak_verb',
            'severity': 'high',
            'original': item['verb'],
            'suggestion': item['suggestion'],
            'alternatives': item['alternatives'],
            'explanation': f'"{item["verb"]}" is a weak action verb. Use "{item["suggestion"]}" for stronger impact.'
        })
    
    for item in overused:
        suggestions.append({
            'type': 'overused_word',
            'severity': 'medium',
            'original': item['word'],
            'count': item['count'],
            'explanation': f'"{item["word"]}" appears {item["count"]} times. Vary your vocabulary.'
        })
    
    sentences = re.split(r'[.!?]+', raw_text)
    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence or len(sentence) < 20:
            continue
        passive = re.findall(r'\b(was|were|been|being|is|are)\s+\w+ed\b', sentence, re.I)
        if passive:
            suggestions.append({
                'type': 'passive_voice',
                'severity': 'medium',
                'original': sentence[:80] + '...' if len(sentence) > 80 else sentence,
                'explanation': 'Consider converting passive voice to active voice for stronger impact.'
            })
    
    if EMERGENT_LLM_KEY and EMERGENT_LLM_KEY != "your-emergent-llm-key-here":
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"suggestions_{resume_id}_{uuid.uuid4()}",
                system_message="You are an expert resume reviewer. Provide specific, actionable suggestions to improve resumes."
            ).with_model("openai", "gpt-5.2")
            
            prompt = f"""Review this resume and provide 3-5 specific improvement suggestions.
Focus on:
1. Summary improvements
2. Experience bullet strengthening
3. Achievement quantification
4. ATS keyword optimization

Resume:
{raw_text[:3000]}

Return a JSON array of suggestions, each with:
- "area": which section (summary/experience/skills/general)
- "suggestion": specific improvement text
- "priority": high/medium/low

Return ONLY valid JSON array, no markdown."""
            
            user_message = UserMessage(text=prompt)
            response = await chat.send_message(user_message)
            ai_suggestions = json.loads(response)
            
            for s in ai_suggestions:
                suggestions.append({
                    'type': 'ai_suggestion',
                    'severity': s.get('priority', 'medium'),
                    'area': s.get('area', 'general'),
                    'suggestion': s.get('suggestion', ''),
                    'explanation': s.get('suggestion', '')
                })
        except Exception as e:
            logger.error(f"AI suggestions failed: {str(e)}")
    
    await analytics_tracker.track_event('suggestions_generated', current_user.id, {'resume_id': resume_id})
    
    return {
        'resume_id': resume_id,
        'suggestions': suggestions,
        'total': len(suggestions),
        'high_priority': len([s for s in suggestions if s.get('severity') == 'high']),
        'medium_priority': len([s for s in suggestions if s.get('severity') == 'medium']),
    }

# ==================== PDF EXPORT ENDPOINTS ====================

@api_router.post("/resumes/{resume_id}/export/pdf")
async def export_resume_pdf(resume_id: str, current_user: User = Depends(verify_token)):
    """Generate and download ATS-friendly PDF of the resume"""
    resume_dict = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    raw_text = resume_dict.get('raw_text', '')
    analysis = resume_dict.get('analysis_data', {})
    
    parsed = resume_parser.parse(raw_text)
    
    contact = analysis.get('contact', {
        'email': parsed.email,
        'phone': parsed.phone,
        'linkedin': parsed.linkedin,
        'github': parsed.github,
        'location': parsed.location
    })
    
    name = analysis.get('parsed_name') or parsed.name or 'Resume'
    summary = analysis.get('summary', '')
    skills = analysis.get('technical_skills', []) + analysis.get('tools_and_frameworks', [])
    experience = analysis.get('experience_entries', parsed.experience_entries)
    education = analysis.get('education', parsed.education_entries)
    projects = analysis.get('projects', parsed.projects)
    certifications = analysis.get('certifications', parsed.certifications)
    achievements = analysis.get('achievements', parsed.achievements)
    
    pdf_bytes = generate_resume_pdf(
        name=name,
        contact=contact,
        summary=summary,
        skills=skills,
        experience=experience or [],
        education=education or [],
        projects=projects or [],
        certifications=certifications or [],
        achievements=achievements or []
    )
    
    if not pdf_bytes:
        raise HTTPException(status_code=500, detail="Failed to generate PDF")
    
    await analytics_tracker.track_event('pdf_exported', current_user.id, {'resume_id': resume_id})
    
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{name.replace(" ", "_")}_resume.pdf"'
        }
    )

# ==================== HEALTH & METRICS ENDPOINTS ====================

@api_router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "version": "3.0.0",
        "description": "Resume Alignment Platform",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

@api_router.get("/analytics/user-stats")
async def get_user_analytics(current_user: User = Depends(verify_token)):
    """Get analytics stats for current user"""
    stats = await analytics_tracker.get_user_stats(current_user.id)
    return stats

# ============================================================
# MODULE 1: AI CAREER ADVISOR ENDPOINTS
# ============================================================

@api_router.post("/career/conversations", response_model=CareerConversation)
async def create_career_conversation(current_user: User = Depends(verify_token)):
    conv = CareerConversation(user_id=current_user.id, title="New Conversation")
    conv_dict = conv.model_dump()
    await db.career_conversations.insert_one(conv_dict)
    conv_dict.pop("_id", None)
    return conv

@api_router.get("/career/conversations", response_model=List[CareerConversation])
async def list_career_conversations(current_user: User = Depends(verify_token)):
    convs = await db.career_conversations.find(
        {"user_id": current_user.id}, {"_id": 0}
    ).sort("updated_at", -1).to_list(100)
    return convs

@api_router.get("/career/conversations/{conversation_id}")
async def get_career_conversation(conversation_id: str, current_user: User = Depends(verify_token)):
    conv = await db.career_conversations.find_one(
        {"id": conversation_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    messages = await db.career_messages.find(
        {"conversation_id": conversation_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(500)
    conv["messages"] = messages
    return conv

@api_router.post("/career/conversations/{conversation_id}/messages")
async def send_career_message(
    conversation_id: str,
    request: CareerChatMessage,
    current_user: User = Depends(verify_token),
):
    conv = await db.career_conversations.find_one(
        {"id": conversation_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    user_msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conversation_id,
        "role": "user",
        "content": request.message,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.career_messages.insert_one(user_msg)
    user_msg.pop("_id", None)

    history_msgs = await db.career_messages.find(
        {"conversation_id": conversation_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(500)
    conversation_history = [{"role": m["role"], "content": m["content"]} for m in history_msgs]

    resume_data = None
    ats_data = None
    skill_gap_data = None
    resumes = await db.resumes.find({"user_id": current_user.id}, {"_id": 0}).to_list(5)
    if resumes:
        latest_resume = resumes[0]
        resume_data = latest_resume.get("analysis_data", {})
        ats_data = resume_data.get("ats_score") if resume_data else None

    try:
        ai_response = await career_advisor.get_response(
            user_message=request.message,
            conversation_history=conversation_history,
            resume_data=resume_data,
            ats_data=ats_data,
            skill_gap_data=skill_gap_data,
        )
    except Exception as e:
        logger.error(f"Career advisor error: {e}")
        ai_response = "I'm sorry, I encountered an error processing your request. Please try again."

    ai_msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conversation_id,
        "role": "assistant",
        "content": ai_response,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.career_messages.insert_one(ai_msg)
    ai_msg.pop("_id", None)

    title = conv.get("title", "New Conversation")
    if title == "New Conversation" and len(history_msgs) <= 1:
        title = request.message[:60] + ("..." if len(request.message) > 60 else "")
    await db.career_conversations.update_one(
        {"id": conversation_id},
        {"$set": {"title": title, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )

    return ai_msg

@api_router.delete("/career/conversations/{conversation_id}")
async def delete_career_conversation(conversation_id: str, current_user: User = Depends(verify_token)):
    conv = await db.career_conversations.find_one(
        {"id": conversation_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await db.career_messages.delete_many({"conversation_id": conversation_id})
    await db.career_conversations.delete_one({"id": conversation_id})
    return {"status": "deleted"}


# ============================================================
# MODULE 2: LEARNING ROADMAP GENERATOR ENDPOINTS
# ============================================================

@api_router.post("/roadmaps/generate")
async def generate_roadmap(
    request: RoadmapGenerateRequest,
    current_user: User = Depends(verify_token),
):
    try:
        resume_data = None
        resumes = await db.resumes.find({"user_id": current_user.id}, {"_id": 0}).to_list(5)
        if resumes:
            latest_resume = resumes[0]
            resume_data = latest_resume.get("analysis_data", {})

        roadmap_data = await learning_roadmap_generator.generate_roadmap(
            target_role=request.target_role,
            resume_data=resume_data,
            additional_context=request.additional_context,
        )

        roadmap_doc = {
            "id": str(roadmap_data.get("id", "")),
            "user_id": current_user.id,
            "target_role": request.target_role,
            "title": str(roadmap_data.get("title", f"{request.target_role} Learning Roadmap")),
            "description": str(roadmap_data.get("description", "")),
            "existing_skills": [str(s) for s in roadmap_data.get("existing_skills", [])],
            "missing_skills": json.loads(json.dumps(roadmap_data.get("missing_skills", []), default=str)),
            "total_weeks": int(roadmap_data.get("total_weeks", 12)),
            "estimated_daily_hours": float(roadmap_data.get("estimated_daily_hours", 2)),
            "completion_message": str(roadmap_data.get("completion_message", "")),
            "progress": {
                "completed_skills": [],
                "percentage": 0,
            },
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }

        await db.roadmaps.insert_one(roadmap_doc)
        roadmap_doc.pop("_id", None)
        return roadmap_doc
    except Exception as e:
        logger.error(f"Roadmap generation error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate roadmap: {str(e)}")

@api_router.get("/roadmaps")
async def list_roadmaps(current_user: User = Depends(verify_token)):
    roadmaps = await db.roadmaps.find(
        {"user_id": current_user.id}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return roadmaps

@api_router.get("/roadmaps/{roadmap_id}")
async def get_roadmap(roadmap_id: str, current_user: User = Depends(verify_token)):
    roadmap = await db.roadmaps.find_one(
        {"id": roadmap_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    return roadmap

@api_router.put("/roadmaps/{roadmap_id}/progress")
async def update_roadmap_progress(
    roadmap_id: str,
    request: RoadmapProgressUpdate,
    current_user: User = Depends(verify_token),
):
    roadmap = await db.roadmaps.find_one(
        {"id": roadmap_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")

    progress = roadmap.get("progress", {"completed_skills": [], "percentage": 0})
    completed_skills = progress.get("completed_skills", [])

    if request.completed:
        if request.skill_name not in completed_skills:
            completed_skills.append(request.skill_name)
    else:
        if request.skill_name in completed_skills:
            completed_skills.remove(request.skill_name)

    missing_skills = roadmap.get("missing_skills", [])
    total = len(missing_skills) if missing_skills else 1
    percentage = round(len(completed_skills) / total * 100)

    progress["completed_skills"] = completed_skills
    progress["percentage"] = percentage

    await db.roadmaps.update_one(
        {"id": roadmap_id},
        {"$set": {"progress": progress, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    return {"progress": progress}

@api_router.delete("/roadmaps/{roadmap_id}")
async def delete_roadmap(roadmap_id: str, current_user: User = Depends(verify_token)):
    roadmap = await db.roadmaps.find_one(
        {"id": roadmap_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    await db.roadmaps.delete_one({"id": roadmap_id})
    return {"status": "deleted"}


# ============================================================
# MODULE 3: AI MOCK INTERVIEW ENDPOINTS
# ============================================================

@api_router.post("/interviews/start")
async def start_interview(
    request: InterviewStartRequest,
    current_user: User = Depends(verify_token),
):
    if request.interview_type not in mock_interviewer.INTERVIEW_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid interview type: {request.interview_type}")
    if request.difficulty not in mock_interviewer.DIFFICULTY_LEVELS:
        raise HTTPException(status_code=400, detail=f"Invalid difficulty: {request.difficulty}")

    type_info = mock_interviewer.INTERVIEW_TYPES[request.interview_type]
    count = type_info["question_count"]

    try:
        resume_data = None
        if request.resume_id:
            resume = await db.resumes.find_one(
                {"id": request.resume_id, "user_id": current_user.id}, {"_id": 0}
            )
            if resume:
                resume_data = resume.get("analysis_data", {})
        else:
            resumes = await db.resumes.find({"user_id": current_user.id}, {"_id": 0}).to_list(1)
            if resumes:
                resume_data = resumes[0].get("analysis_data", {})

        questions = await mock_interviewer.generate_questions(
            interview_type=request.interview_type,
            difficulty=request.difficulty,
            count=count,
            resume_data=resume_data,
            job_description=request.job_description,
            company=request.company,
        )

        questions_clean = json.loads(json.dumps(questions, default=str))

        session = {
            "id": str(uuid.uuid4()),
            "user_id": current_user.id,
            "interview_type": request.interview_type,
            "difficulty": request.difficulty,
            "company": request.company or "",
            "job_description": request.job_description or "",
            "questions": questions_clean,
            "answers": [],
            "current_question_index": 0,
            "status": "in_progress",
            "report": None,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }

        await db.interview_sessions.insert_one(session)
        session.pop("_id", None)
        return session
    except Exception as e:
        logger.error(f"Question generation error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate questions: {str(e)}")

@api_router.get("/interviews")
async def list_interviews(current_user: User = Depends(verify_token)):
    sessions = await db.interview_sessions.find(
        {"user_id": current_user.id}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    for s in sessions:
        s.pop("questions", None)
        s.pop("answers", None)
    return sessions

@api_router.get("/interviews/{session_id}")
async def get_interview(session_id: str, current_user: User = Depends(verify_token)):
    session = await db.interview_sessions.find_one(
        {"id": session_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return session

@api_router.post("/interviews/{session_id}/answer")
async def submit_interview_answer(
    session_id: str,
    request: InterviewAnswerRequest,
    current_user: User = Depends(verify_token),
):
    session = await db.interview_sessions.find_one(
        {"id": session_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    if session.get("status") != "in_progress":
        raise HTTPException(status_code=400, detail="Interview is not in progress")

    questions = session.get("questions", [])
    current_idx = session.get("current_question_index", 0)
    question = None
    for q in questions:
        if q.get("id") == request.question_id:
            question = q
            break

    if not question:
        raise HTTPException(status_code=400, detail="Invalid question ID")

    try:
        evaluation = await mock_interviewer.evaluate_answer(
            question=question,
            answer=request.answer,
            interview_type=session.get("interview_type", "technical"),
            difficulty=session.get("difficulty", "medium"),
        )
    except Exception as e:
        logger.error(f"Answer evaluation error: {e}")
        evaluation = {
            "score": 50,
            "communication_score": 50,
            "technical_score": 50,
            "confidence_score": 50,
            "strengths": [],
            "weaknesses": ["Could not evaluate"],
            "improvement_suggestions": [],
            "better_answer_example": "",
            "follow_up_probes": [],
            "category_feedback": {},
        }

    answer_record = {
        "question_id": request.question_id,
        "question": question,
        "answer": request.answer,
        "evaluation": evaluation,
        "answered_at": datetime.now(timezone.utc).isoformat(),
    }

    answers = session.get("answers", [])
    answers = [a for a in answers if a.get("question_id") != request.question_id]
    answers.append(answer_record)

    next_index = current_idx + 1
    status = "in_progress" if next_index < len(questions) else "completed"

    await db.interview_sessions.update_one(
        {"id": session_id},
        {"$set": {
            "answers": answers,
            "current_question_index": next_index,
            "status": status,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }},
    )

    result = {
        "evaluation": evaluation,
        "current_question_index": next_index,
        "total_questions": len(questions),
        "status": status,
    }

    if next_index < len(questions):
        result["next_question"] = questions[next_index]

    return result

@api_router.post("/interviews/{session_id}/finish")
async def finish_interview(
    session_id: str,
    current_user: User = Depends(verify_token),
):
    session = await db.interview_sessions.find_one(
        {"id": session_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")

    answers = session.get("answers", [])
    if not answers:
        raise HTTPException(status_code=400, detail="No answers to evaluate")

    try:
        report = await mock_interviewer.generate_report(
            session_data=session,
            answers=answers,
        )
    except Exception as e:
        logger.error(f"Report generation error: {e}")
        scores = [a.get("evaluation", {}).get("score", 50) for a in answers]
        avg = sum(scores) // len(scores) if scores else 50
        report = {
            "overall_score": avg,
            "communication_score": avg,
            "technical_score": avg,
            "confidence_score": avg,
            "grade": "B" if avg >= 70 else "C" if avg >= 50 else "D",
            "summary": "Interview completed.",
            "top_strengths": [],
            "areas_for_improvement": [],
            "detailed_feedback": {},
            "action_items": [],
            "recommended_resources": [],
        }

    await db.interview_sessions.update_one(
        {"id": session_id},
        {"$set": {
            "report": report,
            "status": "completed",
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }},
    )

    return report

@api_router.delete("/interviews/{session_id}")
async def delete_interview(session_id: str, current_user: User = Depends(verify_token)):
    session = await db.interview_sessions.find_one(
        {"id": session_id, "user_id": current_user.id}, {"_id": 0}
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    await db.interview_sessions.delete_one({"id": session_id})
    return {"status": "deleted"}


# Metrics endpoint at root level (not under /api prefix)
@app.get("/api/metrics-backend")
async def backend_metrics():
    """Prometheus metrics endpoint - accessible at /api/metrics-backend"""
    return metrics_endpoint()

app.include_router(api_router)

@app.exception_handler(Exception)
async def generic_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {str(exc)}"}
    )

# 404 catch-all route
from starlette.responses import JSONResponse
from starlette.routing import Match

@app.exception_handler(404)
async def not_found_handler(request, exc):
    if request.url.path.startswith("/api/"):
        return JSONResponse(
            status_code=404,
            content={"detail": "Endpoint not found", "path": request.url.path}
        )
    return JSONResponse(
        status_code=404,
        content={"detail": "Not found"}
    )

# Add middleware (order matters - last added is executed first)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add custom middleware
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(MetricsMiddleware)

# Add rate limiting middleware (comment out if Redis is not available)
# Disabled for local Windows development
# try:
#     app.add_middleware(RateLimitMiddleware, redis_url=REDIS_URL)
#     logger.info("Rate limiting middleware enabled")
# except Exception as e:
#     logger.warning(f"Rate limiting middleware disabled: {e}")
logger.info("Rate limiting middleware disabled for local development")

logger.info("Application started with enhanced middleware")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
    logger.info("Database connection closed")