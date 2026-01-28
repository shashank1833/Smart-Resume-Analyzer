# 📋 Resume Alignment Platform - Project Summary

## Version: 3.0.0

## 🎯 What It Does
An AI-powered resume and job alignment platform that provides **transparent, defensible insights** instead of arbitrary scores.

---

## 🏗️ Architecture

```
Frontend (React)  →  Backend (FastAPI)  →  MongoDB
    :3000               :8001               :27017
                           ↓
                    ┌──────┴──────┐
                    │             │
                  Redis      External APIs
              (Rate Limit)   (JSearch, LLM)
```

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `/backend/server.py` | Main API with all endpoints |
| `/backend/services/alignment_engine.py` | Job alignment analysis (NO LLM) |
| `/backend/services/resume_insights.py` | Communication analysis (NO LLM) |
| `/backend/services/version_control.py` | Resume versioning |
| `/frontend/src/pages/Dashboard.js` | Main user dashboard |
| `/frontend/src/components/JobAlignmentCard.js` | Alignment display |
| `/frontend/src/components/ResumeInsightsCard.js` | Insights display |

---

## 🔑 Required API Keys

| Key | Service | Purpose | Get From |
|-----|---------|---------|----------|
| `EMERGENT_LLM_KEY` | Emergent/OpenAI | Resume analysis | Emergent Dashboard → Profile → Universal Key |
| `JSEARCH_API_KEY` | RapidAPI | Job search | rapidapi.com/jsearch |

---

## 🚀 Quick Commands

```bash
# Start everything
sudo supervisorctl restart all

# Check status
sudo supervisorctl status

# View logs
tail -f /var/log/supervisor/backend.err.log
tail -f /var/log/supervisor/frontend.out.log

# Health check
curl http://localhost:8001/api/health
```

---

## ✅ What Works WITHOUT LLM

| Feature | Status |
|---------|--------|
| Resume Upload (PDF) | ✅ Works |
| Version Control | ✅ Works |
| Version Comparison | ✅ Works |
| Job Search (needs JSearch key) | ✅ Works |
| Job Alignment* | ✅ Works |
| Resume Insights* | ✅ Works |
| Analytics Dashboard | ✅ Works |
| Bulk Job Matching* | ✅ Works |

*Requires resume to be analyzed first (needs LLM once)

---

## ❌ What REQUIRES LLM

| Feature | Why |
|---------|-----|
| Resume Analysis | Extracts skills, experience, education from text |

---

## 🔄 v3.0.0 Changes

### Removed
- ❌ ATS scoring
- ❌ ATS optimization tips
- ❌ Arbitrary numeric scores

### Added
- ✅ Job Alignment Engine
- ✅ Resume Communication Insights
- ✅ Analytics tracking
- ✅ Caching service
- ✅ Confidence-based language

---

## 📊 API Endpoints Summary

| Category | Endpoint | Method | Auth |
|----------|----------|--------|------|
| Auth | `/api/auth/register` | POST | No |
| Auth | `/api/auth/login` | POST | No |
| Resume | `/api/resumes/upload` | POST | Yes |
| Resume | `/api/resumes` | GET | Yes |
| Resume | `/api/resumes/{id}` | GET | Yes |
| Resume | `/api/resumes/{id}/analyze` | POST | Yes |
| Resume | `/api/resumes/{id}/versions` | GET | Yes |
| Jobs | `/api/jobs/search` | GET | Yes |
| Jobs | `/api/jobs/align` | POST | Yes |
| Jobs | `/api/jobs/match` | POST | Yes |
| Jobs | `/api/jobs/bulk-match` | POST | Yes |
| Analytics | `/api/analytics/user-stats` | GET | Yes |
| Health | `/api/health` | GET | No |

---

## 🐛 Known Issues

1. **LLM Budget Exceeded** - Solution: Add credits or use own OpenAI key
2. **Version History 500 Error** - MongoDB ObjectId serialization (minor)

---

## 📝 Future Improvements (Not Yet Done)

- [ ] Rule-based resume parser (remove LLM dependency)
- [ ] Demo/sample data for empty states
- [ ] Verdict-driven resume comparison
- [ ] Repeated weakness detection across versions
- [ ] Background processing with progress states

---

## 🔧 Environment Files

- `/backend/.env` - Backend configuration
- `/backend/.env.example` - Backend template
- `/frontend/.env` - Frontend configuration  
- `/frontend/.env.example` - Frontend template

---

**Last Updated:** January 2025
