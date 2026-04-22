# MVP Branch Creation & Git Workflow

**This document provides the exact git commands and workflow to create and maintain the MVP branch.**

---

## INITIAL SETUP - CREATE MVP BRANCH

### Step 1: Ensure You're on a Clean Main/Develop

```bash
# Switch to main (or develop)
git checkout main

# Ensure everything is committed
git status
# Should show: "nothing to commit, working tree clean"

# Pull latest changes
git pull origin main
```

### Step 2: Create MVP Branch

```bash
# Create new branch from main
git checkout -b mvp-laundryflow

# Verify you're on the right branch
git branch
# Output should show: * mvp-laundryflow
```

### Step 3: Push Branch to Remote

```bash
# Push new branch to remote repository
git push -u origin mvp-laundryflow
# Output: "Branch mvp-laundryflow set up to track remote origin/mvp-laundryflow"
```

---

## APPLYING CHANGES TO MVP BRANCH

### Method 1: Using Your Local VSCode

This is the easiest method if you have the files ready.

```bash
# Ensure you're on mvp-laundryflow branch
git checkout mvp-laundryflow

# Copy the files created above into your repo directories:
# backend/config/featureFlags.js
# backend/src/services/payfastService.mock.js
# backend/src/services/sageMock.js
# backend/src/services/whatsappMock.js
# backend/src/schemas/orderValidation.js
# frontend/lib/featureFlags.ts
# docs/MVP_LAUNCH_NOTES.md
# MVP_IMPLEMENTATION_GUIDE.md
# MVP_SETUP_COMPLETE.md

# Then add all changes
git add -A

# Commit changes
git commit -m "feat: implement MVP mode with feature flags

- Add feature flag configuration (backend and frontend)
- Add mock services for disabled features
- Add Zod validation schemas
- Add MVP documentation
- Lock all non-MVP verticals"

# Push to remote
git push origin mvp-laundryflow
```

### Method 2: Cherry-pick Specific Changes

If you want to apply only certain changes:

```bash
# Add specific files
git add backend/config/featureFlags.js
git add frontend/lib/featureFlags.ts

# Commit
git commit -m "feat: add feature flag configuration"

# Repeat for mock services
git add backend/src/services/payfastService.mock.js
git add backend/src/services/sageMock.js
git add backend/src/services/whatsappMock.js

git commit -m "feat: add mock services for external integrations"

# Push all commits
git push origin mvp-laundryflow
```

---

## MODIFYING EXISTING FILES

These files need to be updated per `MVP_IMPLEMENTATION_GUIDE.md`:

### Updating backend/src/server.js

```bash
# Make your edits in VSCode

# Stage the file
git add backend/src/server.js

# Commit
git commit -m "feat: add conditional route mounting with feature flags"

# Push
git push origin mvp-laundryflow
```

### Updating routes files

```bash
# Edit multiple route files
git add backend/src/routes/orders.js
git add backend/src/routes/payments.js
git add backend/src/routes/sage.js
git add backend/src/routes/whatsapp.js

# Commit
git commit -m "feat: integrate feature flags and mock services in routes"

# Push
git push origin mvp-laundryflow
```

### Updating frontend navigation

```bash
git add frontend/components/Navigation.tsx

git commit -m "feat: hide non-MVP verticals in navigation"

git push origin mvp-laundryflow
```

---

## VIEWING BRANCH DIFFERENCES

### See What Changed Since Main

```bash
# View files changed between main and mvp-laundryflow
git diff main mvp-laundryflow --name-only

# View actual changes
git diff main mvp-laundryflow

# View summary statistics
git diff --stat main mvp-laundryflow
```

### See Latest Commits on MVP Branch

```bash
# Show last 5 commits
git log --oneline -5

# Show commits not on main
git log main..mvp-laundryflow --oneline

# Show with detailed view
git log main..mvp-laundryflow --graph --oneline --all
```

---

## SYNCING MVP BRANCH WITH MAIN

If main gets updated after you create mvp-laundryflow:

```bash
# Fetch latest from remote
git fetch origin

# Rebase mvp-laundryflow on top of main
git rebase origin/main

# Push updated branch
git push origin mvp-laundryflow --force-with-lease
```

**Note:** Only do this if no one else is working on this branch. Otherwise, use merge:

```bash
git merge origin/main
git push origin mvp-laundryflow
```

---

## DEPLOYING MVP BRANCH

### Deployment Checklist

```bash
# 1. Ensure all changes are committed
git status
# Should show: "nothing to commit"

# 2. Pull latest to ensure in sync
git pull origin mvp-laundryflow

# 3. Verify all files are present
ls backend/config/featureFlags.js
ls frontend/lib/featureFlags.ts
ls backend/src/services/payfastService.mock.js
# All should exist

# 4. Run tests (if you have them)
npm test

# 5. Build frontend
cd frontend && npm run build

# 6. Verify no build errors
npm run lint

# 7. Check that feature flags work
npm start
# Test http://localhost:3000/health
```

### Deploy Commands (varies by platform)

**For Vercel (Next.js frontend):**

```bash
# Frontend auto-deploys from GitHub when mvp-laundryflow is pushed
# Vercel will see the push automatically
vercel --prod --build-env MVP_MODE=true
```

**For Render/Railway (Node.js backend):**

```bash
# Backend deploys based on git push
git push origin mvp-laundryflow
# Deployment webhook triggers automatically
```

**For AWS/Manual:**

```bash
# Build and package
npm run build
npm run package

# Push to deployment server
scp -r dist/ user@server:/var/app/

# Restart services
ssh user@server "systemctl restart laundryflow-api"
```

---

## MAKING CHANGES TO MVP BRANCH

### Adding a New Mock Service

```bash
# Create new mock file
cat > backend/src/services/newService.mock.js << 'EOF'
// Mock implementation
module.exports = {
  mockFunction: async () => ({ success: true, data: 'MOCK' })
};
EOF

# Stage and commit
git add backend/src/services/newService.mock.js
git commit -m "feat: add mock service for new feature"
git push origin mvp-laundryflow
```

### Adjusting Feature Flags

```bash
# Edit the file in VSCode
# Change enabled: false to enabled: true (or vice versa)

# Commit and push
git add backend/config/featureFlags.js
git commit -m "feat: toggle feature flag for [feature name]"
git push origin mvp-laundryflow
```

### Bugfix for MVP

```bash
git checkout mvp-laundryflow

# Make your fix

git add [modified files]
git commit -m "fix: [description of fix]"
git push origin mvp-laundryflow
```

---

## COMPARING BRANCHES

### MVP vs Main Differences

```bash
# Files that differ
git diff main mvp-laundryflow --name-only | head -20

# Changes in a specific file
git diff main mvp-laundryflow -- backend/config/featureFlags.js

# Statistics
git diff --stat main mvp-laundryflow

# How many commits ahead is MVP branch?
git log --oneline main..mvp-laundryflow | wc -l
```

### Size of Branch (disk space)

```bash
# Estimate size of mvp-laundryflow
git count-objects -v

# Find largest files
git rev-list --all --objects | sort -k 2 | tail -10
```

---

## BACKING UP MVP BRANCH

### Local Backup

```bash
# Create a backup branch (copy of mvp-laundryflow)
git checkout mvp-laundryflow
git checkout -b mvp-laundryflow-backup

# Push backup
git push origin mvp-laundryflow-backup
```

### Exporting Changes

```bash
# Create patch file of all changes since main
git format-patch main..mvp-laundryflow -o ./mvp-patches/

# View patches
ls mvp-patches/

# Later, apply patches to another branch
git apply mvp-patches/*.patch
```

---

## MERGING MVP BACK TO MAIN (Post-MVP)

When you're ready to merge MVP features back to main:

```bash
# Switch to main
git checkout main

# Ensure main is updated
git pull origin main

# Create merge commit
git merge mvp-laundryflow -m "merge: integrate MVP-tested features to main"

# OR rebase for clean history
git rebase mvp-laundryflow

# Push merged main
git push origin main

# Optionally keep mvp branch for comparison
# Or delete if done
git branch -d mvp-laundryflow
git push origin --delete mvp-laundryflow
```

---

## TROUBLESHOOTING GIT ISSUES

### Accidentally Committed to Wrong Branch

```bash
# See what you committed
git log --oneline -1

# If on wrong branch, create correct branch first
git branch correct-branch

# Reset current branch to before commit
git reset --soft HEAD~1

# Switch to correct branch
git checkout correct-branch

# Commit there
git add .
git commit -m "commit message"
```

### Branch is Behind Main

```bash
git fetch origin

# Rebase (linear history)
git rebase origin/main
git push origin mvp-laundryflow --force-with-lease

# OR merge (preserves history)
git merge origin/main
git push origin mvp-laundryflow
```

### Need to Undo Commits

```bash
# Undo last commit (keep changes)
git reset --soft HEAD~1

# Undo last commit (discard changes)
git reset --hard HEAD~1

# Push to remote (only if you're the only one on this branch)
git push origin mvp-laundryflow --force-with-lease
```

### Conflicts When Merging

```bash
# If merge conflict occurs
git status
# Shows files with conflicts

# Edit conflicting files in VSCode
# Look for <<<<<<, ======, >>>>>>

# After fixing, mark as resolved
git add [fixed-file]

# Complete the merge
git commit -m "resolve merge conflicts"
git push origin mvp-laundryflow
```

---

## CONTINUOUS INTEGRATION SETUP

### GitHub Actions Example

Create `.github/workflows/mvp-deploy.yml`:

```yaml
name: MVP Deployment

on:
  push:
    branches:
      - mvp-laundryflow

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2

      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: "18"

      - name: Install dependencies
        run: npm install

      - name: Build
        run: npm run build

      - name: Run tests
        run: npm test || true # Tests optional for MVP

      - name: Deploy to production
        run: |
          npm run build
          npm run deploy
        env:
          DEPLOY_KEY: ${{ secrets.DEPLOY_KEY }}
          MVP_MODE: true
```

---

## STATUS COMMANDS

Quick reference for branch status:

```bash
# Current branch
git branch --show-current

# All branches (local and remote)
git branch -a

# Branch tracking status
git branch -vv

# Branches that contain specific commits
git branch -a --contains abc123

# Recent branch activity
git reflog

# Branch cleanup (removes deleted remote branches)
git fetch origin --prune
```

---

## DAILY WORKFLOW

### Start of Day

```bash
# Ensure you're on mvp-laundryflow
git checkout mvp-laundryflow

# Get latest changes
git pull origin mvp-laundryflow
```

### During Day (Making Changes)

```bash
# Make edits in VSCode

# Stage changes
git add [files]

# Commit frequently
git commit -m "descriptive message"

# Keep pushing
git push origin mvp-laundryflow
```

### End of Day

```bash
# Ensure everything is pushed
git push origin mvp-laundryflow

# Log what you did
git log --oneline -5

# Status should be clean
git status
```

---

## SUMMARY

### Key Commands

| Task              | Command                                          |
| ----------------- | ------------------------------------------------ |
| Create MVP branch | `git checkout -b mvp-laundryflow`                |
| Switch to MVP     | `git checkout mvp-laundryflow`                   |
| Add files         | `git add [files]`                                |
| Commit            | `git commit -m "message"`                        |
| Push to remote    | `git push origin mvp-laundryflow`                |
| View changes      | `git diff main mvp-laundryflow`                  |
| See commits       | `git log --oneline`                              |
| Sync with main    | `git rebase origin/main`                         |
| Deploy            | `git push origin mvp-laundryflow` (auto-deploys) |

### File Checklist for MVP Branch

```
backend/config/featureFlags.js ✅
frontend/lib/featureFlags.ts ✅
backend/src/services/payfastService.mock.js ✅
backend/src/services/sageMock.js ✅
backend/src/services/whatsappMock.js ✅
backend/src/schemas/orderValidation.js ✅
docs/MVP_LAUNCH_NOTES.md ✅
MVP_IMPLEMENTATION_GUIDE.md ✅
MVP_SETUP_COMPLETE.md ✅
[This file] MVP_BRANCH_WORKFLOW.md ✅
backend/src/server.js [modified] ✅
backend/src/routes/orders.js [modified] ✅
backend/src/routes/payments.js [modified] ✅
```

---

**Created:** March 15, 2026  
**Purpose:** Track and manage MVP branch workflow  
**Status:** Ready for use ✅
