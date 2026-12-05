---
trigger: always_on
description: Automatically commit and push project code changes to GitHub (origin/main) without asking, excluding .env and untracked scratch/paper folders.
---

# Auto-Commit & Push to GitHub

Whenever you complete code changes in this project:
1. Verify the build/checks pass for the modified files.
2. Stage only the modified project source/config files (never stage `.env`, credentials, `PAPERS/`, or `scratch/`).
3. Commit with a clear, concise message and push to `origin main` without asking the user for confirmation.
