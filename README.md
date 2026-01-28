# 🎯 Resume Alignment Platform v3.0.0

**An AI-powered resume and job alignment platform that helps candidates tailor, compare, and evolve resumes based on role-specific expectations.**

<div align="center">

![Version](https://img.shields.io/badge/version-3.0.0-blue)
![Status](https://img.shields.io/badge/status-production--ready-green)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110-009688?logo=fastapi)
![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react)
![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248?logo=mongodb)

</div>

---

## 🎯 What This Does

A transparent, insight-driven platform that helps you:
- **Understand resume alignment** with clear explanations (no arbitrary scores)
- **Analyze skill coverage** - matched, partially matched, and missing skills
- **Get recruiter perspective** - what your resume communicates vs fails to communicate
- **Track resume evolution** with version control and comparison tools
- **Match jobs intelligently** using transparent alignment analysis
- **Scale efficiently** with bulk matching for up to 50 jobs at once

**Philosophy:** Transparent, defensible insights over false precision metrics.

---

## ⚡ Quick Start (5 minutes)

### Prerequisites
- Python 3.9+
- Node.js 18+ & Yarn
- MongoDB 7.0
- Redis 7.0 (optional, for rate limiting)

### Installation

```bash
# 1. Clone the repository
git clone <your-repo>
cd resume-alignment-platform

# 2. Backend Setup
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# 3. Configure Environment
cp .env.example .env
# Edit .env with your settings (see Configuration section)

# 4. Start Backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# 5. Frontend Setup (new terminal)
cd frontend
yarn install
yarn start

# 6. Access the Application
# Frontend: http://localhost:3000
# Backend API: http://localhost:8001
# API Docs: http://localhost:8001/docs
```

### Quick Database Setup

```bash
# MongoDB (Docker)
docker run -d -p 27017:27017 --name mongodb mongo:7.0

# Redis - Optional (Docker)
docker run -d -p 6379:6379 --name redis redis:7.0
```

---

## 📁 Project Structure

```
/app
├── backend/
│   ├── server.py                      # Main FastAPI application
│   ├── requirements.txt               # Python dependencies
│   ├── .env                           # Environment variables
│   │
│   ├── services/
│   │   ├── alignment_engine.py        # Job alignment analysis (NO LLM)
│   │   ├── resume_insights.py         # Communication analysis (NO LLM)
│   │   ├── analytics_tracker.py       # Event tracking
│   │   ├── cache_service.py           # Caching layer
│   │   ├── version_control.py         # Resume versioning
│   │   └── matching_algorithm.py      # Job matching algorithm
│   │
│   ├── middleware/
│   │   ├── logging_middleware.py      # Structured JSON logging
│   │   ├── rate_limit.py              # Redis-based rate limiting
│   │   └── metrics.py                 # Prometheus metrics
│   │
│   └── utils/
│       └── pdf_extractor.py           # Hybrid PDF extraction
│
├── frontend/
│   ├── package.json                   # Node dependencies
│   ├── .env                           # Frontend environment
│   │
│   └── src/
│       ├── pages/
│       │   ├── LandingPage.js         # Home page
│       │   ├── Dashboard.js           # User dashboard
│       │   ├── ResumeAnalysisPage.js  # Resume details
│       │   ├── JobsPage.js            # Job search
│       │   ├── JobMatchPage.js        # Alignment results
│       │   ├── VersionControlPage.js  # Version tracking
│       │   ├── AnalyticsPage.js       # Analytics dashboard
│       │   ├── BulkMatchingPage.js    # Bulk job matching
│       │   └── ResumeComparison.js    # Compare resumes
│       │
│       └── components/
│           ├── ResumeInsightsCard.js  # Communication insights
│           ├── JobAlignmentCard.js    # Alignment display
│           └── ui/                    # Reusable UI components
│
└── tests/                             # Test files
```

---

## ⚙️ Configuration

### Backend Environment Variables (`/backend/.env`)

```bash
# Database (Required)
MONGO_URL=mongodb://localhost:27017
DB_NAME=resume_alignment

# Security (Required - CHANGE IN PRODUCTION)
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_ALGORITHM=HS256

# AI/LLM (Required for resume analysis)
EMERGENT_LLM_KEY=your-emergent-llm-key-here
# Get key from: Emergent Profile -> Universal Key

# External APIs (Required for job search)
JSEARCH_API_KEY=your-jsearch-api-key-here
# Get key from: https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch

# Redis (Optional - for rate limiting)
REDIS_URL=redis://localhost:6379/0

# CORS (Adjust for production)
CORS_ORIGINS=*
```

### Frontend Environment Variables (`/frontend/.env`)

```bash
REACT_APP_BACKEND_URL=http://localhost:8001
WDS_SOCKET_PORT=443
```

---

## ✨ Core Features

### 🎯 Job Alignment Engine (No LLM Required)
Transparent analysis that shows:
- **Skill Coverage**: Matched, partially matched, missing critical skills
- **Experience Signals**: Strongly supported, moderate, weak/vague
- **Role Fit Summary**: Plain-English explanation of alignment
- **Actionable Insights**: Specific recommendations

### 📝 Resume Communication Insights (No LLM Required)
Analyzes what your resume:
- **Clearly Communicates**: Technical skills, experience level, domain expertise
- **Fails to Communicate**: Missing sections, vague descriptions
- **Recruiter's Likely Impression**: How recruiters will perceive your resume

### 🔄 Version Control
- Track all resume changes automatically
- Side-by-side version comparison
- Detailed diff visualization
- Communication effectiveness comparison between versions

### 📊 Analytics Dashboard
- Resume evolution timeline
- Top skills density visualization
- Job alignment distribution
- Communication effectiveness radar

### ⚡ Job Matching
- **Single Match**: Detailed alignment analysis
- **Bulk Match**: Process up to 50 jobs simultaneously
- Background processing with progress tracking

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login and get JWT token |

### Resumes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resumes/upload` | Upload resume (PDF) |
| GET | `/api/resumes` | List user's resumes |
| GET | `/api/resumes/{id}` | Get resume details |
| POST | `/api/resumes/{id}/analyze` | Analyze resume (requires LLM) |
| DELETE | `/api/resumes/{id}` | Delete resume |
| POST | `/api/resumes/{id}/update` | Upload new version |
| GET | `/api/resumes/{id}/versions` | Get version history |

### Job Alignment
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/jobs/search` | Search jobs (JSearch API) |
| POST | `/api/jobs/align` | Get alignment analysis (NEW) |
| POST | `/api/jobs/match` | Match job (legacy, uses alignment) |
| POST | `/api/jobs/bulk-match` | Start bulk matching |
| GET | `/api/jobs/bulk-match/{session_id}` | Get bulk match status |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/user-stats` | Get user analytics |
| GET | `/api/health` | Health check |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 19, Tailwind CSS 3.4, Recharts, Radix UI |
| **Backend** | FastAPI 0.110, Python 3.9+ |
| **Database** | MongoDB 7.0 (Motor async driver) |
| **Caching** | Redis 7.0 (optional) |
| **PDF Processing** | pypdf 5.1 + pdfminer.six |
| **AI** | OpenAI GPT-5.2 (via Emergent LLM) |
| **Monitoring** | Prometheus + Grafana |

---

## 🚀 Deployment

### Production Checklist

- [ ] Change `JWT_SECRET` to a secure random value
- [ ] Configure `CORS_ORIGINS` to specific domains
- [ ] Enable HTTPS/TLS
- [ ] Set up Redis for rate limiting
- [ ] Configure database backups
- [ ] Set up health check monitoring
- [ ] Configure resource limits (CPU/memory)

### Using Supervisor (Recommended)

```bash
# Backend
sudo supervisorctl restart backend

# Frontend
sudo supervisorctl restart frontend

# Both
sudo supervisorctl restart all
```

### Using Docker

```bash
# Build and run
docker-compose up -d

# View logs
docker-compose logs -f
```

---

## 🔑 API Keys Required

| Service | Purpose | How to Get |
|---------|---------|------------|
| **EMERGENT_LLM_KEY** | AI resume analysis | Emergent Profile → Universal Key |
| **JSEARCH_API_KEY** | Job search | [RapidAPI JSearch](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch) |

### Features Without API Keys

| Feature | Works Without LLM? | Works Without JSearch? |
|---------|-------------------|------------------------|
| Resume Upload | ✅ Yes | ✅ Yes |
| Resume Analysis | ❌ No (needs LLM) | ✅ Yes |
| Job Search | ✅ Yes | ❌ No (needs JSearch) |
| Job Alignment | ✅ Yes* | ✅ Yes |
| Version Control | ✅ Yes | ✅ Yes |
| Analytics | ✅ Yes | ✅ Yes |

*Job Alignment works if resume has been analyzed previously

---

## 📊 Database Collections

```javascript
// Users
db.users.createIndex({"email": 1}, {unique: true})
db.users.createIndex({"id": 1}, {unique: true})

// Resumes
db.resumes.createIndex({"id": 1}, {unique: true})
db.resumes.createIndex({"user_id": 1})

// Resume Versions
db.resume_versions.createIndex({"resume_id": 1, "version_number": -1})

// Job Alignments (replaces job_matches)
db.job_alignments.createIndex({"user_id": 1, "resume_id": 1})

// Analytics Events
db.analytics_events.createIndex({"user_id": 1, "event_type": 1})

// Bulk Match Sessions
db.bulk_match_sessions.createIndex({"user_id": 1, "status": 1})
```

---

## 🔧 Troubleshooting

### Common Issues

**1. "Budget has been exceeded" error**
- Your Emergent LLM credits are depleted
- Solution: Add more credits in Emergent dashboard or use your own OpenAI key

**2. Backend won't start**
```bash
# Check logs
tail -n 50 /var/log/supervisor/backend.err.log
```

**3. Frontend compilation errors**
```bash
# Clear cache and reinstall
cd frontend
rm -rf node_modules
yarn install
```

**4. MongoDB connection failed**
```bash
# Check if MongoDB is running
docker ps | grep mongo
# Or start it
docker run -d -p 27017:27017 --name mongodb mongo:7.0
```

---

## 📈 What's New in v3.0.0

### Removed
- ❌ ATS scoring (arbitrary numeric scores)
- ❌ ATS optimization tips
- ❌ False precision metrics

### Added
- ✅ Job Alignment Engine with transparent analysis
- ✅ Resume Communication Insights
- ✅ Analytics event tracking
- ✅ Caching service for performance
- ✅ Confidence-based language (not scores)

---

## 📄 License

MIT License - see LICENSE file for details

---

## 🙏 Credits

- FastAPI framework
- React team
- MongoDB
- Tailwind CSS
- Emergent AI

---

**Version**: 3.0.0  
**Last Updated**: January 2025  
**Status**: Production Ready ✅
