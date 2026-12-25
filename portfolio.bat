@echo off
rem ============================================================================
rem  Portfolio tools: citations, papers, preview, checks, build and publishing.
rem
rem  Double-click for a menu, or run from a terminal:
rem    portfolio sync      Sync citations from Google Scholar (visible Chrome),
rem                        then optionally commit + push the data and wait for the deploy
rem    portfolio addpub    Add a publication from its DOI (Crossref)
rem    portfolio preview   Live preview at http://localhost:5173
rem    portfolio check     Tests + data validation
rem    portfolio build     Production build with the GitHub Pages base path
rem    portfolio publish   Check, commit all changes (CV PDFs optional), push, wait for deploy
rem    portfolio status    Git status + latest deploy status and live pages
rem    portfolio doctor    Diagnose the local setup
rem    portfolio og        Regenerate the social preview image
rem ============================================================================
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"

rem Base path for GitHub project pages (https://<user>.github.io/<repo>/).
set "PAGES_BASE=/minhaz-portfolio/"

call :require node || goto :fail_setup
call :require npm || goto :fail_setup
call :require git || goto :fail_setup

if "%~1"=="" goto :menu
call :dispatch %1
exit /b %errorlevel%

:dispatch
if /i "%~1"=="sync"    goto :sync
if /i "%~1"=="addpub"  goto :addpub
if /i "%~1"=="preview" goto :preview
if /i "%~1"=="check"   goto :check
if /i "%~1"=="build"   goto :build
if /i "%~1"=="publish" goto :publish
if /i "%~1"=="status"  goto :status
if /i "%~1"=="doctor"  goto :doctor
if /i "%~1"=="og"      goto :og
if /i "%~1"=="help"    goto :help
echo Unknown command "%~1".
call :help
exit /b 1

rem ---------------------------------------------------------------------------
:menu
cls
echo.
echo   Portfolio tools
echo   ---------------
echo    1  Sync citations from Google Scholar and publish
echo    2  Add a publication by DOI
echo    3  Preview the site locally
echo    4  Run checks: tests and data validation
echo    5  Production build: GitHub Pages base path
echo    6  Publish all changes: commit, push, wait for deploy
echo    7  Git and deployment status
echo    8  Diagnose setup
echo    9  Regenerate social preview image
echo    0  Quit
echo.
choice /c 1234567890 /n /m "  Choose an option: "
set "PICK=%errorlevel%"
if "%PICK%"=="10" exit /b 0
if "%PICK%"=="1" call :sync
if "%PICK%"=="2" call :addpub
if "%PICK%"=="3" call :preview
if "%PICK%"=="4" call :check
if "%PICK%"=="5" call :build
if "%PICK%"=="6" call :publish
if "%PICK%"=="7" call :status
if "%PICK%"=="8" call :doctor
if "%PICK%"=="9" call :og
echo.
pause
goto :menu

rem ---------------------------------------------------------------------------
:sync
echo.
echo == Google Scholar sync ==
echo A Chrome window opens on your Scholar profile and closes by itself.
echo If Google shows a CAPTCHA, solve it in that window within 3 minutes.
echo.
node scripts\sync-scholar.mjs --mode live --browser --build
if errorlevel 1 (
  echo.
  echo No fresh data: the site keeps the last good citation figures. Nothing to publish.
  exit /b 1
)
echo.
git status -s -- site.data
git diff --quiet -- site.data
if not errorlevel 1 (
  echo Citation data is unchanged since the last commit.
  exit /b 0
)
choice /c YN /m "Commit and push the updated citation data"
if errorlevel 2 (
  echo Left uncommitted. Run "portfolio publish" later to publish it.
  exit /b 0
)
call :check || exit /b 1
call :today
git add -- site.data
git commit -q -m "Update citation data from Google Scholar (%TODAY%)" || exit /b 1
call :push_and_wait
exit /b %errorlevel%

rem ---------------------------------------------------------------------------
:addpub
echo.
echo == Add a publication ==
set "DOI="
set "TOPICS="
set /p "DOI=DOI, for example 10.1016/j.solener.2025.114148: "
if not defined DOI (
  echo No DOI given.
  exit /b 1
)
set "DOI=%DOI:"=%"
set /p "TOPICS=Topics, comma separated, optional: "
if defined TOPICS set "TOPICS=%TOPICS:"=%"
echo.
echo Preview of what will be added:
if defined TOPICS (
  call npm run --silent pub:add -- "%DOI%" --topics "%TOPICS%" --dry-run || exit /b 1
) else (
  call npm run --silent pub:add -- "%DOI%" --dry-run || exit /b 1
)
choice /c YN /m "Add this publication"
if errorlevel 2 exit /b 0
if defined TOPICS (
  call npm run --silent pub:add -- "%DOI%" --topics "%TOPICS%" || exit /b 1
) else (
  call npm run --silent pub:add -- "%DOI%" || exit /b 1
)
echo.
echo Added. If it belongs to a research theme, add its slug to data\research.json.
echo Then use "portfolio preview" to look at it and "portfolio publish" to put it online.
exit /b 0

rem ---------------------------------------------------------------------------
:preview
echo.
echo == Live preview: http://localhost:5173  -  press Ctrl+C to stop ==
call npm run dev -- --open
exit /b 0

rem ---------------------------------------------------------------------------
:check
echo.
echo == Checks: Node tests, Python tests, data validation ==
call npm run check
if errorlevel 1 (
  echo.
  echo CHECKS FAILED. Fix the errors above before publishing.
  exit /b 1
)
echo All checks passed.
exit /b 0

rem ---------------------------------------------------------------------------
:build
echo.
echo == Production build, base path %PAGES_BASE% ==
setlocal
set "SITE_BASE=%PAGES_BASE%"
call npm run build
if errorlevel 1 (
  endlocal
  echo BUILD FAILED.
  exit /b 1
)
endlocal
echo Build written to .vitepress\dist
exit /b 0

rem ---------------------------------------------------------------------------
:publish
echo.
echo == Publish ==
git status -s
for /f %%i in ('git status --porcelain ^| find /c /v ""') do set "CHANGES=%%i"
if "%CHANGES%"=="0" (
  echo Nothing to publish: the working tree is clean.
  exit /b 0
)
call :check || exit /b 1
git add -A
rem CV PDFs are rebuilt locally on every build even when nothing changed; CI compiles them anyway.
choice /c NY /m "Include the CV PDFs in assets\ (only if you changed the TeX)"
if errorlevel 2 goto :publish_staged
git reset -q -- "assets/*.pdf"
:publish_staged
git diff --cached --quiet
if not errorlevel 1 (
  echo Nothing staged to commit.
  exit /b 0
)
echo.
echo Files to be committed:
git diff --cached --stat
echo.
set "MSG="
set /p "MSG=Commit message (Enter for 'Update portfolio'): "
if not defined MSG set "MSG=Update portfolio"
set "MSG=%MSG:"=%"
choice /c YN /m "Commit and push these files"
if errorlevel 2 (
  git reset -q
  echo Cancelled. Nothing was committed.
  exit /b 0
)
git commit -q -m "%MSG%" || exit /b 1
call :push_and_wait
exit /b %errorlevel%

rem ---------------------------------------------------------------------------
:status
echo.
echo == Git status ==
git status -s -b
echo.
git log --oneline -5
echo.
echo == Latest deploy ==
node scripts\deploy-status.mjs
exit /b 0

rem ---------------------------------------------------------------------------
:doctor
call npm run doctor
exit /b %errorlevel%

:og
call npm run og-image
exit /b %errorlevel%

rem ---------------------------------------------------------------------------
:push_and_wait
echo.
echo Pushing to GitHub...
git push
if errorlevel 1 (
  echo.
  echo PUSH FAILED. If GitHub asks you to sign in, run "git push" once in a terminal, then retry.
  exit /b 1
)
echo.
echo Waiting for the GitHub Pages deploy, usually about 2 minutes...
node scripts\deploy-status.mjs --wait --timeout 10
exit /b %errorlevel%

:today
for /f %%d in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd"') do set "TODAY=%%d"
exit /b 0

:require
where %1 >nul 2>&1
if errorlevel 1 (
  echo "%1" was not found on PATH. Install it, then run this script again.
  exit /b 1
)
exit /b 0

:fail_setup
echo.
if "%~1"=="" pause
exit /b 1

:help
echo.
echo Usage: portfolio [sync ^| addpub ^| preview ^| check ^| build ^| publish ^| status ^| doctor ^| og]
echo Run without arguments for the menu.
exit /b 0
