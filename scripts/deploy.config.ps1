# Deploy settings for this app. Read by scripts/deploy.ps1.
# Changing this file is a sensitive change (see DEVOPS.md).

# GitHub repo to clone into the live folder.
$RepoUrl = 'https://github.com/jmysterio/fieldnotes-ai.git'

# Separate folder the live app runs from. Only ever holds main commits. Dev work never touches it.
# It needs its own .env (git-ignored, so the clone doesn't have one): the live DATABASE_URL and OWNER_PASSWORD_HASH.
$LiveDir = Join-Path $env:USERPROFILE 'Apps\fieldnotes-ai-live'

# The app listens on 127.0.0.1 only (start:tailnet), so check that address, not localhost (which can try IPv6 first).
# /api/health answers 200 only when the app can reach its database.
$HealthUrl   = 'http://127.0.0.1:3000/api/health'
$HealthTries = 20   # checks, 3 seconds apart (about 1 minute)

# Each step runs inside the live folder. The script stops if a command fails (non-zero exit code).

# Runs before anything changes: refuse without .env, then back up the live database.
$PreDeploy = {
  if (-not (Test-Path '.env')) {
    throw "No .env in $LiveDir. Copy the repo's .env there (live DATABASE_URL and OWNER_PASSWORD_HASH), then run /deploy again."
  }
  # First deploy: packages aren't installed yet, so the backup is taken by hand from the repo folder instead.
  if (Test-Path 'node_modules') { npm run db:backup }
}

$Install = { npm ci }

# Migrations run after the pre-deploy backup, the same order as the manual steps before.
$Build = {
  npm run build
  if ($LASTEXITCODE -eq 0) { npm run db:migrate }
}

# Stop the running app. It's fine if the app isn't running.
# Stopping the task can leave its node process behind, and a copy started by hand may hold the port, so stop any node on 3000 too.
$Stop = {
  Stop-ScheduledTask -TaskName 'XR Fieldbook app' -ErrorAction SilentlyContinue
  Get-NetTCPConnection -State Listen -LocalPort 3000 -ErrorAction SilentlyContinue |
    ForEach-Object { Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue } |
    Where-Object { $_.ProcessName -eq 'node' } |
    Stop-Process -Force
}

# The task runs `npm run start:tailnet` in the live folder, in the background. Set up once; command in ARCHITECTURE.md.
$Start = { Start-ScheduledTask -TaskName 'XR Fieldbook app' }
