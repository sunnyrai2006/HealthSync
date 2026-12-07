@echo off
title Multi-Disease Screening - Setup

echo ======================================
echo   Multi-Disease Screening System
echo   Environment Setup
echo ======================================

if not exist ".venv" (
    echo Creating virtual environment...
    py -3.10 -m venv .venv
)

echo Activating virtual environment...
call .venv\Scripts\activate.bat

echo Upgrading pip...
python -m pip install --upgrade pip

echo Installing project dependencies...
python -m pip install -r requirements.txt

echo.
echo ======================================
echo Setup completed successfully!
echo ======================================

pause
