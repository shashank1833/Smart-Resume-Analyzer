from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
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
import pydantic
from bson import ObjectId

# Fix MongoDB ObjectId JSON serialization for newer Pydantic versions
try:
    # For Pydantic v1
    pydantic.json.ENCODERS_BY_TYPE[ObjectId] = str
except AttributeError:
    # For Pydantic v2, we'll handle ObjectId serialization in the response model
    pass

# Import new middleware and services
from middleware.logging_middleware import RequestLoggingMiddleware, setup_structured_logging
from middleware.rate_limit import RateLimitMiddleware
from middleware.metrics import MetricsMiddleware, metrics_endpoint, RESUME_UPLOADS, RESUME_ANALYSIS, JOB_MATCHES, BULK_MATCHES, MATCH_SCORE_DISTRIBUTION
from utils.pdf_extractor import pdf_extractor
from services.version_control import ResumeVersionControl
from services.matching_algorithm import job_matcher
from services.alignment_engine import alignment_engine
from services.resume_insights import resume_insights
from services.analytics_tracker import create_analytics_tracker
from services.cache_service import cache_service

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Setup structured logging
setup_structured_logging()
logger = logging.getLogger(__name__)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key')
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
    except Exception as e:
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

@api_router.post("/resumes/upload", response_model=Resume)
async def upload_resume(file: UploadFile = File(...), current_user: User = Depends(verify_token)):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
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
        # Use advanced PDF extraction
        extraction_result = pdf_extractor.extract_text_hybrid(contents)
        text = extraction_result['text']
        
        if not text or len(text) < 50:
            RESUME_UPLOADS.labels(status='failed').inc()
            raise HTTPException(
                status_code=400,
                detail=f"Failed to extract meaningful text from PDF. "
                       f"Quality score: {extraction_result.get('quality_score', 0)}"
            )
        
        logger.info(
            f"PDF extracted successfully: {len(text)} chars, "
            f"method: {extraction_result['extraction_method']}, "
            f"quality: {extraction_result['quality_score']}"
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
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    # Check if the resume to replace exists
    existing = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not existing:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    contents = await file.read()
    
    try:
        pdf_reader = PdfReader(io.BytesIO(contents))
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse PDF: {str(e)}")
    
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
    """Delete a resume"""
    result = await db.resumes.delete_one({"id": resume_id, "user_id": current_user.id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    # Also delete associated job matches
    await db.job_matches.delete_many({"resume_id": resume_id, "user_id": current_user.id})
    
    return {"message": "Resume deleted successfully", "id": resume_id}

@api_router.post("/resumes/{resume_id}/analyze", response_model=ResumeAnalysis)
async def analyze_resume(resume_id: str, current_user: User = Depends(verify_token)):
    resume_dict = await db.resumes.find_one({"id": resume_id, "user_id": current_user.id}, {"_id": 0})
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    raw_text = resume_dict['raw_text']
    
    try:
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
        
        Resume text:
        {raw_text}
        
        Return ONLY valid JSON, no markdown or explanations."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        analysis_data = json.loads(response)
        
        # Generate communication insights (replaces ATS scoring)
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

def extract_phrases(text: str, n: int = 2) -> dict:
    """Extract n-word phrases from text"""
    normalized = normalize_text(text)
    words = normalized.split(' ')
    phrases = {}
    
    for i in range(len(words) - n + 1):
        phrase = ' '.join(words[i:i + n])
        if len(phrase) > 4:
            phrases[phrase] = phrases.get(phrase, 0) + 1
    
    return phrases

def calculate_ats_score(raw_text: str, analysis_data: dict) -> dict:
    """Calculate detailed ATS compatibility score using keyword and phrase matching"""
    
    # For accurate ATS scoring, we need a job description to compare against
    # Since we don't have it here, we'll use the analysis data as a proxy
    # and provide general ATS best practices scores
    
    issues = []
    recommendations = []
    
    # Extract keywords from resume
    resume_keywords = extract_keywords(raw_text)
    resume_phrases = extract_phrases(raw_text)
    
    # 1. KEYWORD SCORE (25 points) - Based on keyword density and variety
    keyword_score = 0
    technical_skills = analysis_data.get('technical_skills', [])
    tools_frameworks = analysis_data.get('tools_and_frameworks', [])
    total_keywords = len(technical_skills) + len(tools_frameworks)
    
    if total_keywords >= 15:
        keyword_score = 25
    elif total_keywords >= 10:
        keyword_score = 20
    elif total_keywords >= 5:
        keyword_score = 15
    else:
        keyword_score = 10
        issues.append(f"Limited technical keywords ({total_keywords} found)")
        recommendations.append("Add more relevant technical skills and tools to match job requirements")
    
    # 2. FORMAT SCORE (25 points) - Resume structure and formatting
    format_score = 25
    text_lower = raw_text.lower()
    
    if len(raw_text.strip()) < 200:
        format_score -= 10
        issues.append("Resume is too short (less than 200 characters)")
        recommendations.append("Expand your resume with more detailed descriptions")
    
    if len(raw_text) > 10000:
        format_score -= 5
        issues.append("Resume is too long (over 2 pages)")
        recommendations.append("Condense your resume to 1-2 pages")
    
    has_contact = any(keyword in text_lower for keyword in ['email', '@', 'phone', 'linkedin'])
    if not has_contact:
        format_score -= 5
        issues.append("Missing contact information")
        recommendations.append("Add email, phone, and LinkedIn profile")
    
    format_score = max(0, min(25, format_score))
    
    # 3. STRUCTURE SCORE (25 points) - Section organization
    structure_score = 0
    standard_sections = {
        'experience': ['experience', 'work history', 'employment', 'professional experience'],
        'education': ['education', 'academic', 'degree'],
        'skills': ['skills', 'technical skills', 'competencies'],
        'summary': ['summary', 'profile', 'objective', 'about']
    }
    
    sections_found = 0
    for section_name, keywords in standard_sections.items():
        if any(keyword in text_lower for keyword in keywords):
            sections_found += 1
            structure_score += 6
    
    if sections_found < 3:
        issues.append(f"Missing standard sections (found {sections_found}/4)")
        recommendations.append("Include clear sections: Summary, Experience, Education, Skills")
    
    bullet_indicators = ['•', '●', '◦', '- ', '* ', '✓']
    has_bullets = any(indicator in raw_text for indicator in bullet_indicators)
    if has_bullets:
        structure_score += 1
    else:
        issues.append("No bullet points detected")
        recommendations.append("Use bullet points to list achievements and responsibilities")
    
    structure_score = min(25, structure_score)
    
    # 4. COMPLETENESS SCORE (25 points) - Content completeness
    completeness_score = 0
    
    years_exp = analysis_data.get('years_of_experience', 0)
    if years_exp and years_exp > 0:
        completeness_score += 8
    else:
        issues.append("Years of experience not clearly stated")
        recommendations.append("Clearly indicate years of experience for each role")
    
    education = analysis_data.get('education', [])
    if len(education) > 0:
        completeness_score += 8
    else:
        issues.append("Education section missing or incomplete")
        recommendations.append("Add education details with degree and institution")
    
    certifications = analysis_data.get('certifications', [])
    if len(certifications) > 0:
        completeness_score += 4
    
    # Check for quantifiable achievements
    numbers_found = sum(1 for char in raw_text if char.isdigit())
    if numbers_found >= 10:
        completeness_score += 5
        if numbers_found >= 20:
            completeness_score += 5
    else:
        issues.append("Lack of quantifiable achievements")
        recommendations.append("Add numbers and metrics (e.g., 'Increased sales by 25%', 'Managed team of 10')")
    
    completeness_score = min(25, completeness_score)
    
    # Calculate overall score
    overall_score = keyword_score + format_score + structure_score + completeness_score
    
    # Add recommendations based on score
    if overall_score < 60:
        recommendations.insert(0, "⚠️ CRITICAL: Your resume needs major improvements to pass ATS systems")
    elif overall_score < 75:
        recommendations.insert(0, "⚠️ WARNING: Your resume may not pass many ATS systems - improvements needed")
    elif overall_score >= 85:
        recommendations.insert(0, "✅ EXCELLENT: Your resume is well-optimized for ATS systems")
    
    # Additional ATS tips
    if 'http://' in text_lower or 'https://' in text_lower:
        issues.append("Contains URLs which may confuse ATS systems")
        recommendations.append("Remove or shorten URLs - use text like 'LinkedIn' instead of full URL")
    
    if any(char in raw_text for char in ['#', '@', '&']):
        recommendations.append("Minimize special characters - use words instead (e.g., 'and' instead of '&')")
    
    # Word count check
    word_count = len(raw_text.split())
    if word_count < 300:
        recommendations.append(f"Resume is short ({word_count} words). Aim for 300-800 words for optimal ATS parsing")
    elif word_count > 1000:
        recommendations.append(f"Resume is lengthy ({word_count} words). Consider condensing to 300-800 words")
    
    return {
        'overall_score': round(overall_score, 1),
        'format_score': round(format_score, 1),
        'keyword_score': round(keyword_score, 1),
        'structure_score': round(structure_score, 1),
        'completeness_score': round(completeness_score, 1),
        'issues': issues,
        'recommendations': recommendations,
        'keyword_density': len(resume_keywords),
        'phrase_count': len(resume_phrases),
        'word_count': len(raw_text.split())
    }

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

@api_router.post("/jobs/match", response_model=JobMatch)
async def match_job(resume_id: str, job_data: JobMatchRequest, current_user: User = Depends(verify_token)):
    resume_dict = await db.resumes.find_one({"id": resume_id, "user_id": current_user.id}, {"_id": 0})
    if not resume_dict:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if not resume_dict.get('analysis_data'):
        raise HTTPException(status_code=400, detail="Resume not analyzed yet. Please analyze first.")
    
    try:
        analysis = resume_dict['analysis_data']
        job_data_dict = job_data.model_dump()
        
        # Use advanced matching algorithm
        match_result = job_matcher.calculate_role_weighted_score(
            resume_analysis=analysis,
            job_data=job_data_dict,
            resume_text=resume_dict['raw_text']
        )
        
        # Extract all skills from resume (for backward compatibility)
        resume_skills = set()
        resume_skills.update([s.lower() for s in analysis.get('technical_skills', [])])
        resume_skills.update([s.lower() for s in analysis.get('soft_skills', [])])
        resume_skills.update([s.lower() for s in analysis.get('tools_and_frameworks', [])])
        
        # Extract job required skills
        job_skills = set([s.lower() for s in job_data_dict.get('job_required_skills', [])])
        
        # Calculate matches and gaps
        matched_skills = list(resume_skills.intersection(job_skills))
        skill_gaps = list(job_skills - resume_skills)
        
        # Use the detailed ATS score from resume analysis if available
        base_ats_score = 75
        if analysis.get('ats_analysis'):
            base_ats_score = analysis['ats_analysis']['overall_score']
        
        # Generate ATS tips using AI
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"job_match_{resume_id}_{job_data_dict.get('job_id', 'unknown')}",
            system_message="You are an expert career advisor analyzing job matches."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Generate 5 specific ATS optimization tips for this job application.

Job Title: {job_data_dict.get('job_title')}
Job Description: {job_data_dict.get('job_description')[:500]}
Match Score: {match_result['overall_score']:.1f}%
Missing Skills: {', '.join(match_result['critical_gaps'][:5])}

Provide actionable ATS tips as a JSON array of strings."""
        
        user_message = UserMessage(text=prompt)
        ats_response = await chat.send_message(user_message)
        
        try:
            ats_tips = json.loads(ats_response)
            if not isinstance(ats_tips, list):
                ats_tips = [
                    "Use exact keywords from the job description",
                    "Match your job titles to the posting when possible",
                    "Include relevant metrics and achievements",
                    "Format dates consistently (MM/YYYY)",
                    "Save resume as 'FirstName_LastName_Resume.pdf'"
                ]
        except:
            ats_tips = [
                "Use exact keywords from the job description",
                "Match your job titles to the posting when possible",
                "Include relevant metrics and achievements",
                "Format dates consistently (MM/YYYY)",
                "Save resume as 'FirstName_LastName_Resume.pdf'"
            ]
        
        job_match = JobMatch(
            user_id=current_user.id,
            resume_id=resume_id,
            job_data=job_data_dict,
            match_score=round(match_result['overall_score'], 1),
            skill_gaps=skill_gaps,
            matched_skills=matched_skills,
            recommendations=match_result['recommendations'],
            ats_score=base_ats_score,
            ats_tips=ats_tips
        )
        
        match_dict = job_match.model_dump()
        match_dict['created_at'] = match_dict['created_at'].isoformat()
        match_dict['role_weighted_breakdown'] = match_result['breakdown']
        match_dict['critical_gaps_detailed'] = match_result['critical_gaps']
        
        await db.job_matches.insert_one(match_dict)
        
        # Record metrics
        JOB_MATCHES.labels(status='success').inc()
        MATCH_SCORE_DISTRIBUTION.observe(match_result['overall_score'])
        
        # Return with additional fields
        response = job_match.model_dump()
        response['role_weighted_breakdown'] = match_result['breakdown']
        response['critical_gaps_detailed'] = match_result['critical_gaps']
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        JOB_MATCHES.labels(status='failed').inc()
        logger.error(f"Job matching failed: {str(e)}", exc_info=True)
        
        # Check for API credit/quota errors
        error_message = str(e).lower()
        
        if "insufficient" in error_message or "quota" in error_message or "credit" in error_message:
            raise HTTPException(
                status_code=402,
                detail={
                    "error": "Insufficient credits",
                    "message": "You have run out of API credits. The job matching used basic algorithms. Please top up your Emergent account for AI-powered matching.",
                    "code": "INSUFFICIENT_CREDITS"
                }
            )
        
        # Fallback to basic matching without AI tips
        logger.warning(f"Falling back to basic matching due to error: {str(e)}")
        
        job_match = JobMatch(
            user_id=current_user.id,
            resume_id=resume_id,
            job_data=job_data_dict,
            match_score=50.0,
            skill_gaps=[],
            matched_skills=[],
            recommendations=["Error occurred during AI matching. Using basic matching algorithm."],
            ats_score=base_ats_score if analysis.get('ats_analysis') else 75,
            ats_tips=[
                "Use exact keywords from the job description",
                "Match your job titles to the posting when possible",
                "Include relevant metrics and achievements"
            ]
        )
        
        match_dict = job_match.model_dump()
        match_dict['created_at'] = match_dict['created_at'].isoformat()
        
        await db.job_matches.insert_one(match_dict)
        
        return job_match

@api_router.get("/matches/{resume_id}")
async def get_matches(resume_id: str, current_user: User = Depends(verify_token)):
    matches = await db.job_matches.find(
        {"resume_id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    ).sort("match_score", -1).to_list(100)
    
    for match in matches:
        if isinstance(match['created_at'], str):
            match['created_at'] = datetime.fromisoformat(match['created_at'])
    
    return matches

# ==================== VERSION CONTROL ENDPOINTS ====================

@api_router.get("/resumes/{resume_id}/versions")
async def get_resume_versions(resume_id: str, current_user: User = Depends(verify_token)):
    """Get all versions of a resume"""
    versions = await version_control.get_version_history(resume_id, current_user.id)
    return {"versions": versions, "count": len(versions)}

@api_router.get("/resumes/versions/{version_id}")
async def get_resume_version(version_id: str, current_user: User = Depends(verify_token)):
    """Get a specific version"""
    version = await version_control.get_version(version_id, current_user.id)
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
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
    
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    # Check if resume exists
    existing_resume = await db.resumes.find_one(
        {"id": resume_id, "user_id": current_user.id},
        {"_id": 0}
    )
    
    if not existing_resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    contents = await file.read()
    
    try:
        # Extract text
        extraction_result = pdf_extractor.extract_text_hybrid(contents)
        text = extraction_result['text']
        
        if not text or len(text) < 50:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to extract meaningful text from PDF"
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
    """Background task to process bulk matches"""
    
    try:
        analysis = resume_dict['analysis_data']
        matches = []
        
        for job in jobs:
            try:
                # Use advanced matching algorithm
                match_result = job_matcher.calculate_role_weighted_score(
                    resume_analysis=analysis,
                    job_data=job,
                    resume_text=resume_dict['raw_text']
                )
                
                # Create match record
                job_match = {
                    'id': str(uuid.uuid4()),
                    'user_id': user_id,
                    'resume_id': resume_id,
                    'job_data': job,
                    'match_score': match_result['overall_score'],
                    'role_weighted_score': match_result['overall_score'],
                    'skill_gaps': match_result['critical_gaps'],
                    'matched_skills': [],
                    'recommendations': match_result['recommendations'],
                    'ats_score': analysis.get('ats_analysis', {}).get('overall_score', 75),
                    'ats_tips': [],
                    'created_at': datetime.now(timezone.utc).isoformat(),
                    'breakdown': match_result['breakdown']
                }
                
                # Save match
                await db.job_matches.insert_one(job_match)
                matches.append(job_match['id'])
                
                # Record metric
                MATCH_SCORE_DISTRIBUTION.observe(match_result['overall_score'])
                
            except Exception as e:
                logger.error(f"Failed to match job {job.get('job_id')}: {str(e)}")
                continue
        
        # Sort matches by score and get top 5
        all_matches = await db.job_matches.find(
            {"id": {"$in": matches}},
            {"_id": 0}
        ).sort("match_score", -1).to_list(100)
        
        top_matches = []
        for match in all_matches[:5]:
            top_matches.append({
                'job_title': match['job_data'].get('job_title'),
                'employer': match['job_data'].get('employer_name'),
                'match_score': match['match_score'],
                'match_id': match['id']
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

# ==================== HEALTH & METRICS ENDPOINTS ====================

@api_router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "version": "2.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

# Metrics endpoint at root level (not under /api prefix)
@app.get("/api/metrics-backend")
async def backend_metrics():
    """Prometheus metrics endpoint - accessible at /api/metrics-backend"""
    return metrics_endpoint()

app.include_router(api_router)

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