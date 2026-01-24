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

## ✨ Core Features

### 🎯 Smart Resume Analysis
- **Advanced PDF Extraction**: Hybrid pypdf + pdfminer.six with quality assessment
- **ATS Scoring**: 4-factor breakdown (Format 25%, Keywords 25%, Structure 25%, Completeness 25%)
- **Skills Extraction**: Automatic identification of technical, soft skills, tools, and frameworks
- **AI-Powered Insights**: GPT-5.2 analysis via Emergent LLM

### 🔄 Version Control (NEW)
- Track all resume changes automatically
- Side-by-side version comparison
- Detailed diff visualization (added/removed/modified lines)
- ATS score impact analysis between versions

### 📊 Analytics Dashboard (NEW)
- ATS score timeline charts
- Top skills density visualization
- Job match distribution analysis
- Strength/weakness radar charts

### ⚡ Job Matching
- **Single Match**: Detailed 6-factor weighted scoring
- **Bulk Match** (NEW): Process up to 50 jobs simultaneously with background processing
- Context-aware skill gap analysis
- AI-generated recommendations

### 🔒 Enterprise Security
- Redis-based distributed rate limiting
- JWT authentication with secure expiry
- bcrypt password hashing
- Configurable per-endpoint limits

### 📈 Production Monitoring
- Structured JSON logging
- Prometheus metrics instrumentation
- Pre-configured Grafana dashboards
- Request tracking with unique IDs

---

## 🏗️ System Architecture

```
┌────────────────────────────────────────────────────┐
│              Production Stack                       │
├────────────────────────────────────────────────────┤
│                                                     │
│  Frontend (React) ──▶ Backend (FastAPI) ──▶ MongoDB│
│       :3000              :8001                      │
│                            │                        │
│                     ┌──────┴──────┐                │
│                     │             │                │
│                   Redis      Prometheus            │
│                (Rate Limit)   (Metrics)            │
│                                                     │
│  Monitoring: Grafana ──▶ Dashboards               │
└────────────────────────────────────────────────────┘
```

**Key Components:**
- **Frontend**: React 19 with Tailwind CSS, Recharts for analytics
- **Backend**: FastAPI with async MongoDB (Motor), Redis caching
- **AI**: GPT-5.2 via Emergent LLM for resume analysis
- **Monitoring**: Prometheus metrics + Grafana dashboards
- **Storage**: MongoDB for data, Redis for rate limiting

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

## 📚 API Reference

**Base URL**: `https://your-domain.com/api` | **Docs**: `/docs` (Swagger UI)

### Authentication
All endpoints require JWT token: `Authorization: Bearer <token>`

```bash
# Register
POST /api/auth/register
{"email": "user@example.com", "password": "secure_pass", "name": "John Doe"}

# Login
POST /api/auth/login
{"email": "user@example.com", "password": "secure_pass"}
```

### Core Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/resumes/upload` | POST | Upload PDF resume |
| `/api/resumes/{id}/analyze` | POST | Analyze resume with AI |
| `/api/resumes/{id}/update` | POST | Upload new version |
| `/api/resumes/{id}/versions` | GET | Get version history |
| `/api/resumes/versions/compare` | POST | Compare two versions |
| `/api/jobs/match` | POST | Match resume to single job |
| `/api/jobs/bulk-match` | POST | Match to multiple jobs |
| `/api/jobs/bulk-match/{session_id}` | GET | Check bulk match status |
| `/api/health` | GET | Health check |
| `/api/metrics-backend` | GET | Prometheus metrics |

**Full API documentation with request/response examples**: See [API_DOCS.md](docs/API_DOCS.md) or visit `/docs` endpoint.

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