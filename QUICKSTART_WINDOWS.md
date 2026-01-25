# Quick Start Guide - Windows 🚀

## Fastest Way to Get Started on Windows

### Option 1: Automated Setup (Recommended) ⭐

**Using PowerShell (Recommended):**
1. Right-click `setup_windows.ps1` → "Run with PowerShell"
2. Follow the prompts
3. Configure `.env` file with your credentials
4. Run backend and frontend (see commands below)

**Using Command Prompt:**
1. Double-click `setup_windows.bat`
2. Follow the prompts
3. Configure `.env` file with your credentials
4. Run backend and frontend (see commands below)

---

### Option 2: Manual Setup

#### Step 1: Install Dependencies
```bash
# Open Command Prompt in project root
cd app\backend
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
pip install -r requirements.txt
```

#### Step 2: Configure Environment
Edit `app\backend\.env`:
```env
MONGO_URL=mongodb://localhost:27017/
DB_NAME=resume_screening
JWT_SECRET=your-secret-key
EMERGENT_LLM_KEY=your-key-here
```

#### Step 3: Start Backend
```bash
cd app\backend
python -m uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

#### Step 4: Start Frontend (New Terminal)
```bash
cd app\frontend
npm install
npm start
```

---

## Running the Application

After setup, use these commands each time you want to run the app:

**Terminal 1 - Backend:**
```bash
cd app\backend
# If using virtual environment:
venv\Scripts\activate
# Start server:
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

**Terminal 2 - Frontend:**
```bash
cd app\frontend
npm start
```

**Access the app:** http://localhost:3000

---

## Common Commands

### Check if setup is working:
```bash
cd app\backend
python -c "from emergentintegrations.llm.chat import LlmChat, UserMessage; print('Success!')"
```

### Reinstall emergentintegrations:
```bash
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --force-reinstall
```

### Check MongoDB is running:
```bash
# Open Services (Win + R → services.msc)
# Look for "MongoDB" service
```

### Kill process on port 8001 or 3000:
```bash
netstat -ano | findstr :8001
taskkill /PID <PID> /F
```

---

## Troubleshooting

### "emergentintegrations not found"
```bash
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --force-reinstall
```

### "MongoDB connection failed"
- Option A: Install MongoDB locally: https://www.mongodb.com/try/download/community
- Option B: Use MongoDB Atlas (cloud): https://www.mongodb.com/cloud/atlas

### "Cannot activate PowerShell script"
```bash
# Run PowerShell as Administrator:
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

---

## What You Need

### Required:
- ✅ Python 3.9+
- ✅ Node.js 14+
- ✅ MongoDB (local or Atlas)
- ✅ EMERGENT_LLM_KEY (for AI features)

### Optional:
- Redis (disabled by default on Windows)
- JSEARCH_API_KEY (app uses mock data if not provided)

---

## Getting API Keys

### EMERGENT_LLM_KEY:
1. Log into your Emergent account
2. Go to Profile → Universal Key
3. Copy the key
4. Paste into `.env` file

### MongoDB Atlas (Free):
1. Create account: https://www.mongodb.com/cloud/atlas
2. Create free M0 cluster
3. Get connection string
4. Use in `.env` file as MONGO_URL

---

## Need More Help?

📖 See **WINDOWS_SETUP.md** for detailed instructions
🐛 Check error messages in the terminal
💡 Make sure all environment variables are set correctly

---

**Happy Coding! 🎉**
