# DEVOPS.md

How changes to fieldnotes-ai reach `main`. Having this file at the root keeps the git-guard hook on here, which blocks pushes to `main`, force-pushes and `--no-verify`.

This repo follows Agent Hub (`jmysterio/agent-hub`); `AGENT-HUB.md` names the version it uses. Branches, features, releases and deploys: Agent Hub's `devops/template/DEVOPS.md`. Stories and agents: Agent Hub's `AGILE-PROCESS.md`. Only this repo's own rules are below; anything else goes into Agent Hub, not here.

## What's different here

- **Live and dev are separate.** The live app runs from `%USERPROFILE%\Apps\fieldnotes-ai-live` on port 3000 and changes only through `/deploy`. The repo folder is dev: port 3001 and the `fieldbook_dev` database. Never run the live app from the repo folder.
- **Deploys back up first.** `/deploy` backs up the live database, then installs, builds and runs migrations. Rolling back the code doesn't roll back a migration: see `docs/recovery.md`.
- **Phone checks use the production build.** Before I merge a visual change, I check it on my iPhone from `npm run build && npm run start:check`, never the dev server. Steps are in `CLAUDE.md`.
- **The release gate here is an early version and only reports** (`dry_run` in `.github/release-gate.json`). It looks once, about 5 minutes after a feature pull request opens, and doesn't add labels. CI also runs on drafts and on pushes to release and hotfix branches. Updating them to Agent Hub's current versions is a separate change that waits for my OK.
- **Extra sensitive files:** sign-in, session and password code counts as sensitive, along with everything else under `sensitive_paths` in `.github/release-gate.json`.
- How the app is built: `ARCHITECTURE.md`. Status and plan: `docs/learning/STATUS.md`.
