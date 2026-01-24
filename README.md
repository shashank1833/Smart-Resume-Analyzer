# 🚀 AI Resume Screening System v2.0 - Enterprise Edition

**Transform your resume into your competitive advantage**

<div align="center">

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![Status](https://img.shields.io/badge/status-production--ready-green)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110-009688?logo=fastapi)
![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react)
![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248?logo=mongodb)

</div>

---

## 🎯 What This Does

An AI-powered platform that helps you:
- **Optimize resumes** for Applicant Tracking Systems (ATS) with detailed scoring
- **Match jobs intelligently** using advanced 6-factor weighted algorithms  
- **Track resume evolution** with version control and comparison tools
- **Visualize performance** through comprehensive analytics dashboards
- **Scale efficiently** with bulk matching for up to 50 jobs at once

Built for job seekers, career coaches, and recruiters who need production-grade tools.

---

## ⚡ Quick Start (5 minutes)

```bash
# 1. Clone and setup
git clone <your-repo>
cd ai-resume-screening

# 2. Backend
cd backend
pip install -r requirements.txt
cp .env.example .env  # Add your EMERGENT_LLM_KEY
uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# 3. Frontend (new terminal)
cd frontend
yarn install
yarn start

# 4. Access
# Frontend: http://localhost:3000
# Backend API: http://localhost:8001
# API Docs: http://localhost:8001/docs
```

**Need MongoDB?** `docker run -d -p 27017:27017 mongo:7.0`

**Need Redis?** `docker run -d -p 6379:6379 redis:7.0` (optional for rate limiting)

---

## ✨ Features

### Phase 1 (Implemented) ✅

#### 🔄 **Resume Version Control**
- Track all resume changes with automatic versioning
- Compare different versions side-by-side
- Generate detailed diffs showing additions/deletions
- Metadata tracking for each version (word count, sections changed, etc.)

#### 🎯 **Advanced Job Matching Algorithm**
- **Role-Weighted Scoring** (6-factor analysis):
  - Mandatory Skills: 40% weight
  - Preferred Skills: 20% weight
  - Experience Level: 15% weight
  - Soft Skills: 10% weight
  - Domain Expertise: 10% weight
  - Certifications: 5% weight
- Context-aware keyword extraction
- Soft-skill evaluation from resume text
- Detailed gap analysis with priority ratings

#### ⚡ **Bulk Job Matching**
- Match 1 resume against up to 50 jobs simultaneously
- Background processing with session tracking
- Ranked results with top 5 recommendations
- Progress monitoring via session API

#### 📄 **Advanced PDF Extraction**
- Hybrid approach: pypdf + pdfminer.six
- Quality assessment (0-100 score)
- Automatic fallback strategies
- Noise removal and text cleaning
- Support for text-based and complex PDFs

#### 📊 **Production Monitoring**
- Structured JSON logging
- Prometheus metrics instrumentation
- Grafana dashboards (pre-configured)
- Request tracking with unique IDs
- Performance metrics (latency, throughput)

#### 🔒 **Security & Rate Limiting**
- Redis-based distributed rate limiting
- Per-endpoint configurable limits
- Graceful fallback when Redis unavailable
- JWT authentication with token expiry
- Secure password hashing (bcrypt)

#### 📈 **ATS Score Analysis**
- 4-factor scoring:
  - Format Score (25%)
  - Keyword Score (25%)
  - Structure Score (25%)
  - Completeness Score (25%)
- Detailed issues and recommendations
- Keyword density analysis
- Section completeness checks

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      KUBERNETES CLUSTER                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐  HTTPS   ┌──────────────┐    ┌──────────────┐│
│  │   FRONTEND   │◀────────▶│   BACKEND    │───▶│   MongoDB    ││
│  │  React +  TW │          │   FastAPI    │    │  (Primary)   ││
│  │  Port: 3000  │          │  Port: 8001  │    │              ││
│  └──────┬───────┘          └───────┬──────┘    └──────────────┘│
│         │                          │                             │
│         │                  ┌───────┴────────┐                   │
│         │                  │                │                   │
│         │           ┌──────▼─────┐  ┌──────▼──────┐           │
│         │           │   REDIS    │  │  SendGrid   │           │
│         │           │ Rate Limit │  │   (Email)   │           │
│         │           │ & Cache    │  │             │           │
│         │           └────────────┘  └─────────────┘           │
│         │                                                       │
│         │  ┌─────────────────────────────────────────────────┐│
│         └─▶│       MONITORING (External Deployment)          ││
│            │  Prometheus ──▶ Grafana ──▶ Dashboards         ││
│            │  Scrapes /api/metrics-backend from FastAPI     ││
│            └─────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

### Request Flow

```
User → Frontend → Nginx → Backend → MongoDB
                                   ↓
                            Redis (rate limit)
                                   ↓
                            Prometheus (metrics)
```

### Data Flow

```
PDF Upload → Advanced Extractor (pypdf/pdfminer)
           → Quality Assessment
           → Version Creation
           → MongoDB Storage

Resume Analysis → GPT-5.2 (via Emergent LLM)
                → ATS Scoring Algorithm
                → Metrics Recording
                → Database Update

Job Matching → Advanced Algorithm (6-factor)
             → AI Recommendations
             → Score Distribution
             → Match Storage
```

---

## 🛠️ Tech Stack

### Backend
- **FastAPI** 0.110 - High-performance async web framework
- **Motor** 3.3 - Async MongoDB driver
- **MongoDB** 7.0+ - Document database
- **pypdf** 5.1 + **pdfminer.six** - PDF text extraction
- **Redis** 5.2 - Rate limiting & caching
- **Prometheus Client** - Metrics collection
- **emergentintegrations** - AI/LLM integration
- **bcrypt** - Password hashing
- **PyJWT** - JWT authentication

### Frontend
- **React** 19.0 - UI library
- **Tailwind CSS** 3.4 - Utility-first CSS
- **Radix UI** - Accessible component primitives
- **Recharts** 3.6 - Data visualization
- **Axios** - HTTP client
- **React Router** 7.5 - Routing

### DevOps & Monitoring
- **Kubernetes** - Container orchestration
- **Prometheus** - Metrics aggregation
- **Grafana** - Visualization & dashboards
- **Supervisor** - Process management
- **Nginx** - Reverse proxy

---

## 📦 Installation

### Prerequisites

```bash
- Python 3.10+
- Node.js 18+
- MongoDB 7.0+
- Redis 7.0+ (optional, for rate limiting)
- Yarn 1.22+
```

### Quick Start

```bash
# 1. Clone repository
git clone <your-repo>
cd ai-resume-screening

# 2. Backend setup
cd backend
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your keys:
#   - EMERGENT_LLM_KEY
#   - MONGO_URL
#   - REDIS_URL (if using Redis)

# 3. Frontend setup
cd ../frontend
yarn install

# Configure environment
cp .env.example .env
# Edit .env with backend URL

# 4. Start services
# Backend
cd ../backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# Frontend
cd ../frontend
yarn start

# 5. (Optional) Start monitoring
cd ../monitoring
docker-compose up -d
```

### Docker Deployment

```bash
# Build images
docker build -t resume-backend:v2 ./backend
docker build -t resume-frontend:v2 ./frontend

# Run with compose
docker-compose up -d
```

### Kubernetes Deployment

```bash
# Deploy backend
kubectl apply -f k8s/backend-deployment.yaml

# Deploy monitoring
kubectl apply -f monitoring/kubernetes-deployment.yaml

# Check status
kubectl get pods
```

---

## 📚 API Documentation

### Base URL
```
Production: https://your-domain.com/api
Development: http://localhost:8001/api
```

### Authentication

All protected endpoints require JWT token in Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### Core Endpoints

#### **Authentication**

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "secure_password",
  "name": "John Doe"
}

Response: {
  "token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "secure_password"
}

Response: 200 OK (same as register)
```

```http
GET /api/auth/me
Authorization: Bearer <token>

Response: {
  "id": "uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "created_at": "2025-01-24T12:00:00Z"
}
```

#### **Resume Management**

```http
POST /api/resumes/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: resume.pdf

Response: {
  "id": "uuid",
  "user_id": "uuid",
  "filename": "resume.pdf",
  "upload_date": "2025-01-24T12:00:00Z",
  "raw_text": "extracted text...",
  "current_version": 1,
  "extraction_metadata": {
    "text": "...",
    "page_count": 2,
    "extraction_method": "pypdf",
    "quality_score": 95.5
  }
}
```

```http
POST /api/resumes/{resume_id}/analyze
Authorization: Bearer <token>

Response: {
  "technical_skills": ["Python", "React", "AWS"],
  "soft_skills": ["Leadership", "Communication"],
  "certifications": ["AWS Certified"],
  "tools_and_frameworks": ["FastAPI", "MongoDB"],
  "years_of_experience": 5.5,
  "education": [
    {"degree": "BS Computer Science", "institution": "MIT"}
  ],
  "domain_expertise": ["Web Development", "Cloud Architecture"],
  "summary": "Experienced full-stack developer...",
  "ats_analysis": {
    "overall_score": 87.5,
    "format_score": 23.0,
    "keyword_score": 22.5,
    "structure_score": 22.0,
    "completeness_score": 20.0,
    "issues": ["Missing contact info"],
    "recommendations": ["Add LinkedIn profile"]
  }
}
```

#### **Version Control**

```http
POST /api/resumes/{resume_id}/update
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: resume_v2.pdf

Response: Resume object with current_version incremented
```

```http
GET /api/resumes/{resume_id}/versions
Authorization: Bearer <token>

Response: {
  "versions": [
    {
      "id": "resume_id_v2",
      "version_number": 2,
      "created_at": "2025-01-24T14:00:00Z",
      "change_summary": "+50 words, +3 lines, ~2 lines modified"
    },
    {
      "id": "resume_id_v1",
      "version_number": 1,
      "created_at": "2025-01-24T12:00:00Z",
      "change_summary": "Initial version"
    }
  ],
  "count": 2
}
```

```http
POST /api/resumes/versions/compare?version1_id=v1&version2_id=v2
Authorization: Bearer <token>

Response: {
  "version1": {...},
  "version2": {...},
  "text_diff": [
    {"type": "unchanged", "content": "John Doe"},
    {"type": "removed", "content": "Old experience"},
    {"type": "added", "content": "New experience"}
  ],
  "analysis_diff": {
    "skills_added": ["Kubernetes", "Docker"],
    "skills_removed": [],
    "ats_score_change": +5.5,
    "ats_score_v1": 82.0,
    "ats_score_v2": 87.5
  },
  "change_stats": {
    "lines_added": 5,
    "lines_removed": 2,
    "lines_modified": 3,
    "similarity_percentage": 92.5
  }
}
```

#### **Job Matching**

```http
POST /api/jobs/match?resume_id=uuid
Authorization: Bearer <token>
Content-Type: application/json

{
  "job_id": "job_123",
  "job_title": "Senior Full Stack Developer",
  "employer_name": "TechCorp",
  "job_description": "We are looking for...",
  "job_required_skills": ["Python", "React", "AWS"],
  "job_city": "San Francisco",
  "job_country": "US"
}

Response: {
  "id": "match_uuid",
  "match_score": 87.5,
  "role_weighted_breakdown": {
    "mandatory_skills": 85.0,
    "preferred_skills": 90.0,
    "experience_level": 100.0,
    "soft_skills": 75.0,
    "domain_expertise": 80.0,
    "certifications": 100.0
  },
  "skill_gaps": ["Kubernetes"],
  "matched_skills": ["Python", "React", "AWS"],
  "critical_gaps_detailed": [
    {
      "skill": "Kubernetes",
      "priority": "recommended",
      "reason": "Preferred by employer",
      "impact": "Would strengthen your application"
    }
  ],
  "recommendations": [
    "Strong technical skills match!",
    "Consider obtaining Kubernetes certification"
  ],
  "ats_score": 87.5,
  "ats_tips": [
    "Use exact keywords from job description",
    "Highlight relevant project experience"
  ]
}
```

#### **Bulk Matching**

```http
POST /api/jobs/bulk-match
Authorization: Bearer <token>
Content-Type: application/json

{
  "resume_id": "uuid",
  "job_query": "software engineer python",
  "num_jobs": 20
}

Response: {
  "session_id": "bulk_session_uuid",
  "status": "processing",
  "total_jobs": 20,
  "message": "Bulk matching started. Use session_id to check progress."
}
```

```http
GET /api/jobs/bulk-match/{session_id}
Authorization: Bearer <token>

Response: {
  "id": "bulk_session_uuid",
  "status": "completed",
  "total_jobs": 20,
  "matches": ["match_id_1", "match_id_2", ...],
  "top_matches": [
    {
      "job_title": "Senior Software Engineer",
      "employer": "Google",
      "match_score": 95.5,
      "match_id": "match_id_1"
    },
    ...
  ]
}
```

### Monitoring Endpoints

```http
GET /api/health
Response: {
  "status": "healthy",
  "version": "2.0.0",
  "timestamp": "2025-01-24T12:00:00Z"
}
```

```http
GET /api/metrics-backend
Response: Prometheus metrics format
# HELP http_requests_total Total HTTP requests
# TYPE http_requests_total counter
http_requests_total{method="POST",endpoint="/api/resumes/upload",status_code="200"} 150
...
```

---

## 📊 Monitoring

See [MONITORING_GUIDE.md](monitoring/MONITORING_GUIDE.md) for detailed setup instructions.

### Quick Setup

1. **Deploy Prometheus + Grafana:**
```bash
kubectl apply -f monitoring/kubernetes-deployment.yaml
```

2. **Access Dashboards:**
- Grafana: `http://localhost:3000` (admin/admin123)
- Prometheus: `http://localhost:9090`

3. **Import Dashboard:**
- Upload `monitoring/grafana-dashboard.json`

### Key Metrics

- **HTTP Metrics**: Request rate, latency, error rate
- **Resume Uploads**: Success/failure rate
- **Resume Analysis**: Processing time, success rate
- **Job Matches**: Match rate, score distribution
- **Bulk Matching**: Session completion rate
- **ATS Scores**: Score distribution histogram

---

## 🗄️ Database Schema

### Collections

#### `users`
```javascript
{
  "_id": ObjectId,
  "id": "uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "password_hash": "bcrypt_hash",
  "created_at": ISODate("2025-01-24T12:00:00Z"),
  "role": "user"  // or "recruiter"
}
```

#### `resumes`
```javascript
{
  "_id": ObjectId,
  "id": "uuid",
  "user_id": "uuid",
  "filename": "resume.pdf",
  "upload_date": ISODate("2025-01-24T12:00:00Z"),
  "raw_text": "extracted text...",
  "analysis_data": {
    "technical_skills": [...],
    "ats_analysis": {...}
  },
  "current_version": 2,
  "extraction_metadata": {
    "quality_score": 95.5,
    "extraction_method": "pypdf"
  }
}
```

#### `resume_versions` (NEW)
```javascript
{
  "_id": ObjectId,
  "id": "resume_id_v2",
  "resume_id": "uuid",
  "user_id": "uuid",
  "version_number": 2,
  "filename": "resume_v2.pdf",
  "raw_text": "text...",
  "analysis_data": {...},
  "created_at": ISODate("2025-01-24T14:00:00Z"),
  "change_summary": "+50 words, +3 lines",
  "diff_metadata": {
    "old_word_count": 500,
    "new_word_count": 550,
    "similarity_ratio": 0.95
  }
}
```

#### `job_matches`
```javascript
{
  "_id": ObjectId,
  "id": "uuid",
  "user_id": "uuid",
  "resume_id": "uuid",
  "job_data": {...},
  "match_score": 87.5,
  "role_weighted_score": 87.5,
  "role_weighted_breakdown": {
    "mandatory_skills": 85.0,
    "preferred_skills": 90.0,
    ...
  },
  "skill_gaps": ["Kubernetes"],
  "matched_skills": ["Python", "React"],
  "critical_gaps_detailed": [...],
  "recommendations": [...],
  "ats_score": 87.5,
  "ats_tips": [...],
  "created_at": ISODate("2025-01-24T12:00:00Z")
}
```

#### `bulk_match_sessions` (NEW)
```javascript
{
  "_id": ObjectId,
  "id": "uuid",
  "user_id": "uuid",
  "resume_id": "uuid",
  "total_jobs": 20,
  "status": "completed",  // processing, completed, failed
  "matches": ["match_id_1", "match_id_2", ...],
  "top_matches": [
    {
      "job_title": "...",
      "employer": "...",
      "match_score": 95.5,
      "match_id": "..."
    }
  ],
  "created_at": ISODate("2025-01-24T12:00:00Z")
}
```

### Indexes (Recommended)

```javascript
// Users
db.users.createIndex({"email": 1}, {unique: true})
db.users.createIndex({"id": 1}, {unique: true})

// Resumes
db.resumes.createIndex({"id": 1}, {unique: true})
db.resumes.createIndex({"user_id": 1})

// Resume Versions
db.resume_versions.createIndex({"id": 1}, {unique: true})
db.resume_versions.createIndex({"resume_id": 1, "version_number": -1})

// Job Matches
db.job_matches.createIndex({"id": 1}, {unique: true})
db.job_matches.createIndex({"user_id": 1, "resume_id": 1})
db.job_matches.createIndex({"match_score": -1})

// Bulk Match Sessions
db.bulk_match_sessions.createIndex({"id": 1}, {unique: true})
db.bulk_match_sessions.createIndex({"user_id": 1})
db.bulk_match_sessions.createIndex({"status": 1})
```

---

## ⚙️ Configuration

### Backend Environment Variables

```bash
# Database
MONGO_URL=mongodb://localhost:27017
DB_NAME=resume_screening

# Security
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_ALGORITHM=HS256

# AI/LLM
EMERGENT_LLM_KEY=sk-emergent-your-key-here

# External APIs
JSEARCH_API_KEY=your-jsearch-key-here
SENDGRID_API_KEY=your-sendgrid-key-here

# Redis
REDIS_URL=redis://localhost:6379/0

# CORS
CORS_ORIGINS=*  # Change to specific domains in production
```

### Frontend Environment Variables

```bash
REACT_APP_BACKEND_URL=https://your-backend-domain.com
WDS_SOCKET_PORT=443
ENABLE_HEALTH_CHECK=false
```

### Rate Limiting Configuration

Edit `/app/backend/middleware/rate_limit.py`:

```python
self.limits = {
    '/api/auth/register': {'requests': 5, 'window': 3600},
    '/api/auth/login': {'requests': 10, 'window': 600},
    '/api/resumes/upload': {'requests': 20, 'window': 3600},
    '/api/resumes/*/analyze': {'requests': 50, 'window': 3600},
    '/api/jobs/match': {'requests': 100, 'window': 3600},
    'default': {'requests': 1000, 'window': 3600}
}
```

---

## 🚀 Deployment

### Production Checklist

- [ ] Change default JWT_SECRET
- [ ] Configure CORS_ORIGINS to specific domains
- [ ] Enable HTTPS/TLS
- [ ] Set up Redis for rate limiting
- [ ] Configure Prometheus + Grafana
- [ ] Set up database backups
- [ ] Configure email notifications (SendGrid)
- [ ] Enable application-level logging
- [ ] Set up health check monitoring
- [ ] Configure resource limits (CPU/memory)

### Kubernetes Deployment

See deployment manifests in `/k8s` directory.

### Docker Deployment

```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Environment-Specific Configs

- **Development**: `.env.development`
- **Staging**: `.env.staging`
- **Production**: `.env.production`

---

## 📖 Additional Documentation

- [Monitoring Setup Guide](monitoring/MONITORING_GUIDE.md)
- [API Testing Guide](docs/API_TESTING.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

---

## 🤝 Support

For issues, questions, or contributions:
- GitHub Issues: [repository]/issues
- Email: support@your-domain.com

---

## 📄 License

MIT License - see LICENSE file for details

---

## 🙏 Acknowledgments

- FastAPI framework
- MongoDB team
- Prometheus + Grafana communities
- OpenAI for GPT models
- All contributors

---

**Version**: 2.0.0  
**Last Updated**: January 2025  
**Status**: Production Ready ✅