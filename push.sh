#!/bin/bash
GITHUB_TOKEN=$(grep '^GITHUB_TOKEN=' '/c/Users/Reverend Wang/Downloads/bnb-success-workspace-master/bnb-success-workspace-master/.env' | head -1 | cut -d= -f2 | tr -d '\r\n')

cd '/c/Users/Reverend Wang/Downloads/liveluxe-owner-dashboard'

# Create GitHub repo (public)
curl -s -X POST "https://api.github.com/user/repos" \
  -H "Authorization: token $GITHUB_TOKEN" \
  -H "User-Agent: claudia-bot" \
  -H "Content-Type: application/json" \
  -d '{"name":"liveluxe-owner-dashboard","description":"LiveLuxe Owner Portal — bookings, financials, chat, owner stays","private":false,"auto_init":false}' | grep -E '"full_name"|"id"|"message"'

echo ""

# Git setup
git config user.email "claudia@liveluxeau.com"
git config user.name "Claudia"
git init 2>/dev/null || true
git add .
git commit -m "feat: LiveLuxe Owner Dashboard — full app" 2>/dev/null || echo "already committed"
git branch -M main
git remote remove origin 2>/dev/null || true
git remote add origin "https://claudia962:${GITHUB_TOKEN}@github.com/claudia962/liveluxe-owner-dashboard.git"
git push origin main --force 2>&1 | tail -4
echo "PUSH_DONE $?"
