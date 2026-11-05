@echo off
title ScrollLess Server Starter
echo ===================================================
echo Starting ScrollLess Platform (Backend + Frontend)...
echo ===================================================

echo [1/2] Starting Backend API on http://localhost:4000...
start "ScrollLess Backend" cmd /k "cd /d "%~dp0backend" && npm.cmd run dev"

ping 127.0.0.1 -n 3 >nul

echo [2/2] Starting Frontend Vite Dev Server on http://localhost:5173...
start "ScrollLess Frontend" cmd /k "cd /d "%~dp0frontend" && npm.cmd run dev"

echo.
echo ===================================================
echo Both servers are launching in separate windows!
echo Once started, open: http://localhost:5173
echo ===================================================


