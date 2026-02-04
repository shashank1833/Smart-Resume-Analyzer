# 🚀 Quick Start Guide

## 5-Minute Setup

### Step 1: Start MongoDB

```bash
# Using Docker (Recommended)
docker run -d -p 27017:27017 --name mongodb mongo:7.0

# Verify it's running
docker ps | grep mongo
```

### Step 2: Setup Backend

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
source venv/bin/activate  # Mac/Linux
# OR
venv\Scripts\activate     # Windows

# Install dependencies
pip install -r requirements.txt
sudo pip install emergentintegrations==0.1.1 --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/


# Setup environment - Create .env file with the following content:
# ------------------------------------------------------------------
# MONGO_URL=mongodb://localhost:27017
# DB_NAME=resume_db
# JWT_SECRET=your-secret-key-change-in-production
# JWT_ALGORITHM=HS256
# EMERGENT_LLM_KEY=  <-- Required: Get from emergentagent.com
# JSEARCH_API_KEY=   <-- Required: Get from rapidapi.com
# SENDGRID_API_KEY=
# REDIS_URL=redis://localhost:6379/0
# CORS_ORIGINS=*
# ------------------------------------------------------------------

# Start server
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Step 3: Setup Frontend

```bash
# Open new terminal
cd frontend

# Install dependencies
yarn install

# Setup environment
cp .env.example .env

# Start development server
yarn start
```

### Step 4: Access Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8001
- **API Docs**: http://localhost:8001/docs

---

## Getting API Keys

### 1. Emergent LLM Key (for AI Resume Analysis)
1. Go to [Emergent Dashboard](https://emergentagent.com)
2. Click on Profile icon
3. Go to "Universal Key"
4. Copy the key
5. Paste in `backend/.env` as `EMERGENT_LLM_KEY`

### 2. JSearch API Key (for Job Search)
1. Go to [RapidAPI JSearch](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch)
2. Subscribe to the free tier
3. Copy your API key
4. Paste in `backend/.env` as `JSEARCH_API_KEY`

---

## Features That Work Without API Keys

| Feature | Without EMERGENT_LLM_KEY | Without JSEARCH_API_KEY |
|---------|--------------------------|-------------------------|
| Resume Upload | ✅ Works | ✅ Works |
| Resume Analysis | ❌ Needs key | ✅ Works |
| Job Search | ✅ Works | ❌ Needs key |
| Job Alignment | ⚠️ Needs analyzed resume | ✅ Works |
| Version Control | ✅ Works | ✅ Works |
| Resume Comparison | ✅ Works | ✅ Works |

---

## Common Commands

```bash
# Restart backend
sudo supervisorctl restart backend

# Restart frontend
sudo supervisorctl restart frontend

# View backend logs
tail -f /var/log/supervisor/backend.err.log

# View frontend logs
tail -f /var/log/supervisor/frontend.out.log

# Check service status
sudo supervisorctl status
```

---

## Troubleshooting

### "Budget has been exceeded"
Your AI credits are depleted. Either:
1. Add more credits in Emergent dashboard
2. Use your own OpenAI API key

### Backend won't start
```bash
# Check logs
tail -n 100 /var/log/supervisor/backend.err.log

# Common fixes:
pip install -r requirements.txt  # Missing dependencies
```

### Frontend compilation errors
```bash
cd frontend
rm -rf node_modules
yarn install
yarn start
```

### MongoDB connection failed
```bash
# Make sure MongoDB is running
docker start mongodb
# OR
docker run -d -p 27017:27017 --name mongodb mongo:7.0
```
