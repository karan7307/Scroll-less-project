@echo off
title ScrollLess Server Starter
echo ===================================================
echo Starting ScrollLess Platform (Backend + Frontend)...
echo ===================================================

echo [1/2] Starting Backend API on http://localhost:4000...
start "ScrollLess Backend" /D "%~dp0backend" cmd /k npm run dev

timeout /t 2 /nobreak >nul

echo [2/2] Starting Frontend Vite Dev Server on http://localhost:5173...
start "ScrollLess Frontend" /D "%~dp0frontend" cmd /k npm run dev

echo.
echo ===================================================
echo Both servers are launching in separate windows!
echo Once started, open: http://localhost:5173
echo ===================================================
timeout /t 5 >nul

