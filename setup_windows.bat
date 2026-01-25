@echo off
REM =====================================================
REM Windows Setup Script for AI Resume Screening System
REM =====================================================

echo.
echo ========================================
echo AI Resume Screening System - Setup
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH
    echo Please install Python from https://www.python.org/downloads/
    echo Make sure to check "Add Python to PATH" during installation
    pause
    exit /b 1
)

echo [OK] Python found
echo.

REM Navigate to backend directory
cd /d "%~dp0backend"

echo [STEP 1/5] Creating virtual environment...
if exist venv (
    echo Virtual environment already exists, skipping...
) else (
    python -m venv venv
    echo [OK] Virtual environment created
)
echo.

echo [STEP 2/5] Activating virtual environment...
call venv\Scripts\activate.bat
echo [OK] Virtual environment activated
echo.

echo [STEP 3/5] Installing emergentintegrations library...
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --quiet
echo [OK] emergentintegrations installed
echo.

echo [STEP 4/5] Installing backend dependencies...
pip install -r requirements.txt --quiet
echo [OK] Backend dependencies installed
echo.

echo [STEP 5/5] Verifying installation...
python -c "from emergentintegrations.llm.chat import LlmChat, UserMessage; print('[OK] emergentintegrations import successful!')"
echo.

echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Configure your .env file in the backend folder
echo 2. Install frontend dependencies: cd ..\frontend ^&^& npm install
echo 3. Start backend: cd ..\backend ^&^& venv\Scripts\activate ^&^& uvicorn server:app --reload
echo 4. Start frontend: cd ..\frontend ^&^& npm start
echo.
echo See WINDOWS_SETUP.md for detailed instructions
echo.
pause
