# =====================================================
# Windows Setup Script for AI Resume Screening System
# PowerShell Version
# =====================================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "AI Resume Screening System - Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if Python is installed
try {
    $pythonVersion = python --version 2>&1
    Write-Host "[OK] Python found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] Python is not installed or not in PATH" -ForegroundColor Red
    Write-Host "Please install Python from https://www.python.org/downloads/" -ForegroundColor Yellow
    Write-Host "Make sure to check 'Add Python to PATH' during installation" -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""

# Navigate to backend directory
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location "$scriptPath\backend"

# Step 1: Create virtual environment
Write-Host "[STEP 1/5] Creating virtual environment..." -ForegroundColor Yellow
if (Test-Path "venv") {
    Write-Host "Virtual environment already exists, skipping..." -ForegroundColor Gray
} else {
    python -m venv venv
    Write-Host "[OK] Virtual environment created" -ForegroundColor Green
}
Write-Host ""

# Step 2: Activate virtual environment
Write-Host "[STEP 2/5] Activating virtual environment..." -ForegroundColor Yellow

# Check execution policy
$executionPolicy = Get-ExecutionPolicy
if ($executionPolicy -eq "Restricted") {
    Write-Host "[WARNING] PowerShell execution policy is Restricted" -ForegroundColor Yellow
    Write-Host "Attempting to set policy to RemoteSigned for current user..." -ForegroundColor Yellow
    try {
        Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force
        Write-Host "[OK] Execution policy updated" -ForegroundColor Green
    } catch {
        Write-Host "[ERROR] Failed to update execution policy. Please run as Administrator:" -ForegroundColor Red
        Write-Host "Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser" -ForegroundColor Yellow
        Read-Host "Press Enter to exit"
        exit 1
    }
}

& .\venv\Scripts\Activate.ps1
Write-Host "[OK] Virtual environment activated" -ForegroundColor Green
Write-Host ""

# Step 3: Install emergentintegrations
Write-Host "[STEP 3/5] Installing emergentintegrations library..." -ForegroundColor Yellow
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --quiet
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] emergentintegrations installed" -ForegroundColor Green
} else {
    Write-Host "[WARNING] emergentintegrations installation had issues" -ForegroundColor Yellow
}
Write-Host ""

# Step 4: Install backend dependencies
Write-Host "[STEP 4/5] Installing backend dependencies..." -ForegroundColor Yellow
Write-Host "This may take a few minutes..." -ForegroundColor Gray
pip install -r requirements.txt --quiet
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Backend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "[WARNING] Some dependencies may have failed to install" -ForegroundColor Yellow
}
Write-Host ""

# Step 5: Verify installation
Write-Host "[STEP 5/5] Verifying installation..." -ForegroundColor Yellow
try {
    python -c "from emergentintegrations.llm.chat import LlmChat, UserMessage; print('[OK] emergentintegrations import successful!')"
    Write-Host "[OK] Installation verified successfully!" -ForegroundColor Green
} catch {
    Write-Host "[WARNING] Verification failed. Please check the installation manually" -ForegroundColor Yellow
}
Write-Host ""

# Check if .env file exists
if (-not (Test-Path ".env")) {
    Write-Host "[INFO] .env file not found. Creating template..." -ForegroundColor Yellow
    
    $envTemplate = @"
# Database Configuration
MONGO_URL=mongodb://localhost:27017/
DB_NAME=resume_screening

# Security
JWT_SECRET=your-super-secret-jwt-key-change-this

# AI Integration
EMERGENT_LLM_KEY=your-emergent-llm-key-here

# Job Search API (Optional)
JSEARCH_API_KEY=your-jsearch-api-key-here

# Redis (Optional)
REDIS_URL=redis://localhost:6379/0

# CORS Settings
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
"@
    
    $envTemplate | Out-File -FilePath ".env" -Encoding utf8
    Write-Host "[OK] Template .env file created. Please update with your credentials." -ForegroundColor Green
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Configure your .env file in the backend folder" -ForegroundColor White
Write-Host "2. Install frontend dependencies:" -ForegroundColor White
Write-Host "   cd ..\frontend" -ForegroundColor Gray
Write-Host "   npm install" -ForegroundColor Gray
Write-Host ""
Write-Host "To start the application:" -ForegroundColor Yellow
Write-Host "Terminal 1 (Backend):" -ForegroundColor White
Write-Host "   cd backend" -ForegroundColor Gray
Write-Host "   .\venv\Scripts\Activate.ps1" -ForegroundColor Gray
Write-Host "   uvicorn server:app --host 0.0.0.0 --port 8001 --reload" -ForegroundColor Gray
Write-Host ""
Write-Host "Terminal 2 (Frontend):" -ForegroundColor White
Write-Host "   cd frontend" -ForegroundColor Gray
Write-Host "   npm start" -ForegroundColor Gray
Write-Host ""
Write-Host "See WINDOWS_SETUP.md for detailed instructions" -ForegroundColor Cyan
Write-Host ""

Read-Host "Press Enter to exit"
