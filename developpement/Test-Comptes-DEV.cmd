@echo off
setlocal
chcp 65001 >nul
title MesRecettes DEV - Essai Google
where node >nul 2>nul || (echo Node.js 24 requis. & pause & exit /b 1)
node "%~dp0tests\serveur-comptes.mjs"
if errorlevel 1 pause
