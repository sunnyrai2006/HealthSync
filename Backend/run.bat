@echo off
title Multi Disease - API Launcher

set "PYTHON=.venv\Scripts\python.exe"
set "METABOLIC_PYTHON=metabolic_env\Scripts\python.exe"
set "LIVER_PYTHON=liver_env\Scripts\python.exe"

echo ==========================================
echo       MULTI DISEASE API LAUNCHER
echo ==========================================

if not exist "%PYTHON%" (
    echo ERROR: Main Python environment not found!
    echo Expected: %PYTHON%
    pause
    exit /b 1
)

echo Main Python environment found!
echo.

REM ==========================================
REM IMAGE SCREENING APIS
REM ==========================================

echo Starting Bone and Joint API...
start "Bone API - 8000" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn bone_joint_api:app --host 127.0.0.1 --port 8000 --reload"

echo Starting Eye API...
start "Eye API - 8001" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn eye_api:app --host 127.0.0.1 --port 8001 --reload"

echo Starting Respiratory API...
start "Respiratory API - 8002" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn respiratory_api:app --host 127.0.0.1 --port 8002 --reload"

echo Starting Diabetes API...
start "Diabetes API - 8003" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn diabetes_api:app --host 127.0.0.1 --port 8003 --reload"

echo Starting Dental API...
start "Dental API - 8004" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn dental_api:app --host 127.0.0.1 --port 8004 --reload"

REM ==========================================
REM MEDICINE AND DISEASE APIS
REM ==========================================

echo Starting Medicine API...
start "Medicine API - 8005" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn medicine_api:app --host 127.0.0.1 --port 8005 --reload"

echo Starting Disease API...
start "Disease API - 8006" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn disease_api:app --host 127.0.0.1 --port 8006 --reload"

REM ==========================================
REM NUTRITION APIS
REM ==========================================

echo Starting Nutrition Value API...
start "Nutrition API - 8007" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn nutrition_api:app --host 127.0.0.1 --port 8007 --reload"

echo Starting Meal Plan API...
start "Meal Plan API - 8008" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn meal_plan_api:app --host 127.0.0.1 --port 8008 --reload"

REM ==========================================
REM ADDITIONAL SCREENING APIS
REM ==========================================

echo Starting Kidney API...
start "Kidney API - 8009" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn kidney_api:app --host 127.0.0.1 --port 8009 --reload"

echo Starting Skin API...
start "Skin API - 8010" /D "%~dp0" cmd /k "%PYTHON% -m uvicorn skin_api:app --host 127.0.0.1 --port 8010 --reload"

echo Starting Liver API...

if exist "%LIVER_PYTHON%" (
    start "Liver API - 8011" /D "%~dp0" cmd /k "%LIVER_PYTHON% -m uvicorn liver_api:app --host 127.0.0.1 --port 8011 --reload"
) else (
    echo WARNING: Liver Python environment not found!
    echo Liver API was not started.
)

REM ==========================================
REM METABOLIC API
REM ==========================================

echo Starting Metabolic API...

if exist "%METABOLIC_PYTHON%" (
    start "Metabolic API - 8012" /D "%~dp0" cmd /k "%METABOLIC_PYTHON% -m uvicorn metabolic_api:app --host 127.0.0.1 --port 8012 --reload"
) else (
    echo WARNING: Metabolic Python environment not found!
    echo Expected: %METABOLIC_PYTHON%
    echo Metabolic API was not started.
)

REM ==========================================
REM COMPLETED
REM ==========================================

echo.
echo ==========================================
echo       ALL API COMMANDS LAUNCHED!
echo ==========================================
echo.
pause