# CI/CD Implementation - Homestead

## Status: Implemented

The CI/CD pipeline has been set up with the following configuration.

---

## What Was Created

### 1. GitHub Actions Workflows

**`.github/workflows/ci.yml`** - Runs on every PR to `main`:
- Lint & Format check (ESLint + Prettier)
- TypeScript type checking
- Unit tests with Jest (with coverage report)
- Production build validation

**`.github/workflows/deploy.yml`** - Runs on merge to `main`:
- All CI checks (lint, typecheck, unit tests)
- E2E tests with Playwright
- Deploy to Firebase Hosting

### 2. Supporting Files

| File | Purpose |
|------|---------|
| `.github/CODEOWNERS` | Auto-assigns @hcardak and @dantreiman as reviewers |
| `.github/pull_request_template.md` | Standardized PR template |

### 3. Package.json Update

Added `typecheck` script:
```json
"typecheck": "tsc --noEmit"
```

---

## Required GitHub Setup

### Step 1: Add Repository Secrets

Go to: **Repository → Settings → Secrets and variables → Actions → New repository secret**

Add these secrets:

| Secret Name | Value |
|-------------|-------|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Your Firebase API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | your-project.firebaseapp.com |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | your-project-id |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | your-project.appspot.com |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Your sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Your app ID |
| `FIREBASE_SERVICE_ACCOUNT` | Service account JSON (see below) |

### Step 2: Create Firebase Service Account

1. Go to [Firebase Console](https://console.firebase.google.com) → Project Settings → Service Accounts
2. Click "Generate new private key"
3. Copy the entire JSON content
4. Add it as `FIREBASE_SERVICE_ACCOUNT` secret in GitHub

### Step 3: Configure Branch Protection

Go to: **Repository → Settings → Branches → Add rule**

For `main` branch:
- [x] Require a pull request before merging
  - [x] Require approvals: 1
  - [x] Dismiss stale pull request approvals when new commits are pushed
- [x] Require status checks to pass before merging
  - Required checks: `Lint & Format`, `Type Check`, `Unit Tests`, `Build`
- [x] Require conversation resolution before merging
- [x] Do not allow bypassing the above settings

### Step 4: Initialize Firebase Hosting (if not done)

Run locally:
```bash
cd homestead-nextjs
npm install -g firebase-tools
firebase login
firebase init hosting
```

Select:
- Use existing project
- Public directory: `.next`
- Single-page app: No
- Automatic builds with GitHub: No (we handle this with Actions)

---

## CI/CD Flow

```
Developer creates PR
        │
        ▼
┌─────────────────────────────────────┐
│     CI Workflow (ci.yml)            │
│  ┌─────────┐  ┌───────────┐         │
│  │  Lint   │  │ Typecheck │  (parallel)
│  └─────────┘  └───────────┘         │
│  ┌─────────┐  ┌───────────┐         │
│  │  Test   │  │   Build   │  (parallel)
│  └─────────┘  └───────────┘         │
└─────────────────────────────────────┘
        │
        ▼
   Code Review by @hcardak / @dantreiman
        │
        ▼
   PR Merged to main
        │
        ▼
┌─────────────────────────────────────┐
│    Deploy Workflow (deploy.yml)     │
│  ┌─────────────────────────────┐    │
│  │ All CI Checks + E2E Tests   │    │
│  └─────────────────────────────┘    │
│              │                      │
│              ▼                      │
│  ┌─────────────────────────────┐    │
│  │   Deploy to Firebase        │    │
│  └─────────────────────────────┘    │
└─────────────────────────────────────┘
```

---

## Testing Locally Before PR

Run these commands to catch issues before CI:

```bash
# All checks
npm run lint && npm run typecheck && npm run test && npm run build

# Or individually
npm run lint          # ESLint
npm run format:check  # Prettier
npm run typecheck     # TypeScript
npm run test          # Unit tests
npm run build         # Build check
npm run test:e2e      # E2E tests (optional, slower)
```

---

## Troubleshooting

### Build fails with missing env vars
Ensure all `NEXT_PUBLIC_FIREBASE_*` secrets are added to GitHub.

### E2E tests fail
- Check Playwright report artifact in GitHub Actions
- Run `npm run test:e2e` locally to debug

### Firebase deploy fails
- Verify `FIREBASE_SERVICE_ACCOUNT` contains valid JSON
- Ensure service account has Firebase Hosting Admin role

### CODEOWNERS not working
- Ensure both @hcardak and @dantreiman have write access to the repository
