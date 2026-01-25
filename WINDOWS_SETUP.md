# Windows Setup Guide for AI Resume Screening System 🪟

This guide will help you set up and run the AI Resume Screening System on Windows.

## Prerequisites

- Windows 10/11
- Python 3.9+ installed ([Download Python](https://www.python.org/downloads/))
- Git installed ([Download Git](https://git-scm.com/download/win))
- A code editor (VS Code recommended)

---

## Step-by-Step Setup

### 1. Install Python Dependencies

Open **Command Prompt** or **PowerShell** as Administrator:

```bash
# Navigate to the backend directory
cd path\to\your\project\app\backend

# Create a virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# For Command Prompt:
venv\Scripts\activate.bat
# For PowerShell:
venv\Scripts\Activate.ps1

# Install emergentintegrations (custom library)
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

# Install all other dependencies
pip install -r requirements.txt
```

**Verify Installation:**
```bash
python -c "from emergentintegrations.llm.chat import LlmChat, UserMessage; print('Import successful!')"
```

---

### 2. Setup MongoDB

#### Option A: MongoDB Atlas (Cloud - Easiest) ⭐ RECOMMENDED

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free account
3. Create a free cluster (M0 tier)
4. Click "Connect" → "Connect your application"
5. Copy the connection string
6. Replace `<password>` with your database password
7. Use this connection string in your `.env` file

#### Option B: Local MongoDB Installation

1. Download MongoDB Community Edition: https://www.mongodb.com/try/download/community
2. Run the installer (use default settings)
3. MongoDB will run as a Windows service automatically
4. Connection string: `mongodb://localhost:27017/`

**Verify MongoDB is running:**
```bash
# Open Command Prompt
mongo --version
```

---

### 3. Setup Environment Variables

Create or edit `/app/backend/.env` file:

```env
# Database Configuration
MONGO_URL=mongodb://localhost:27017/
# OR for MongoDB Atlas:
# MONGO_URL=mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority

DB_NAME=resume_screening

# Security
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# AI Integration (Get from your Emergent account)
EMERGENT_LLM_KEY=your-emergent-llm-key-here

# Job Search API (Optional - will use mock data if not provided)
JSEARCH_API_KEY=your-jsearch-api-key-here

# Redis (Optional - disabled by default for Windows)
REDIS_URL=redis://localhost:6379/0

# CORS Settings
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

---

### 4. Install Frontend Dependencies

Open a **new** Command Prompt/PowerShell window:

```bash
# Navigate to frontend directory
cd path\to\your\project\app\frontend

# Install Node.js dependencies (make sure you have Node.js installed)
npm install
# OR if you have yarn:
yarn install
```

---

### 5. Start the Application

#### Start Backend Server

In the first terminal (with venv activated):

```bash
cd app\backend
python -m uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8001
INFO:     Application startup complete.
```

#### Start Frontend Server

In the second terminal:

```bash
cd app\frontend
npm start
# OR
yarn start
```

The app will open at: **http://localhost:3000**

---

## Troubleshooting Common Windows Issues

### Issue 1: "emergentintegrations not found"

**Solution:**
```bash
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --force-reinstall
```

### Issue 2: "Cannot activate virtual environment in PowerShell"

**Solution:**
```bash
# Run PowerShell as Administrator and execute:
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

# Then try activating again:
venv\Scripts\Activate.ps1
```

### Issue 3: "MongoDB connection failed"

**Solution:**
- Check if MongoDB service is running:
  - Press `Win + R`, type `services.msc`, press Enter
  - Look for "MongoDB" service and make sure it's running
- OR use MongoDB Atlas (cloud) instead

### Issue 4: "Redis connection errors"

**Solution:**
Redis is disabled by default for Windows development. The app will work without it.

### Issue 5: "Module 'PyPDF2' not found"

**Solution:**
The requirements.txt has been updated to use `pypdf` instead. If you see this error:
```bash
pip uninstall PyPDF2
pip install pypdf
```

### Issue 6: "Port 8001 or 3000 already in use"

**Solution:**
```bash
# Find what's using the port:
netstat -ano | findstr :8001
netstat -ano | findstr :3000

# Kill the process (replace PID with actual process ID):
taskkill /PID <PID> /F
```

### Issue 7: Path issues with backslashes

**Solution:**
Use forward slashes or raw strings in Python:
```python
# Good:
path = "C:/Users/YourName/project/app"
# OR
path = r"C:\Users\YourName\project\app"
```

---

## Alternative: Use Docker Desktop (Recommended for Production-like Setup)

If you want an easier setup that matches the production environment:

1. Install [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/)
2. Open Command Prompt in project root:
   ```bash
   docker-compose up --build
   ```
3. Access the app at: http://localhost:3000

---

## Testing the Setup

1. Open browser: http://localhost:3000
2. Register a new account
3. Upload a PDF resume
4. Analyze the resume
5. Search and match jobs

---

## Need Help?

- Check backend logs in the terminal where you ran uvicorn
- Check frontend console in browser (F12 → Console tab)
- Make sure all environment variables are set correctly
- Verify MongoDB is running

---

## Quick Start Commands (Summary)

```bash
# Backend (Terminal 1)
cd app\backend
venv\Scripts\activate
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
pip install -r requirements.txt
python -m uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# Frontend (Terminal 2)
cd app\frontend
npm install
npm start
```

---

## System Requirements

- **RAM:** 4GB minimum, 8GB recommended
- **Storage:** 2GB free space
- **Network:** Internet connection required for AI features
- **OS:** Windows 10/11 (64-bit)

---

**Congratulations! 🎉 Your AI Resume Screening System should now be running on Windows!**
