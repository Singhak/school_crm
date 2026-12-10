# Branching Strategy - Day 1 Se Lock Hai

## Branches
- main - Live jaisa code, hamesha stable. Direct Push BANNED hai.
- develop - Sab Feature yahan milenge, Testing yahan hogi.
- feature/STORY-xxx-name - Har Story ke liye ek Branch, develop se banegi.
- hotfix/xxx - Live me bug aaya to, main se banegi.

## Branch Kaise Banegi - Step By Step

### Step 1: Main Pehla Commit - Day 1 - Sirf Ek Baar
git init
git branch -M main
git add .
git commit -m "chore: initial project setup - Day 1 main branch"
git remote add origin <tumhara-repo-url>
git push -u origin main

### Step 2: Develop Banao - Main Se
git checkout -b develop
git push -u origin develop

### Step 3: Feature Branch Banao - Develop Se, Main Se Nahi
git checkout develop
git pull origin develop
git checkout -b feature/STORY-101-enquiry
git push -u origin feature/STORY-101-enquiry

## Branch Protection - GitHub Me Setting Karo
- main: Require PR, Require 1 Approval, Require Eval Pass, Direct Push Block.
- develop: Require PR, Require Eval Pass.

## Commit Message Ka Format
- [STORY-101] feat: enquiry form banaya
- [STORY-101] fix: mobile validation ka bug fix kiya
- [STORY-101] chore: changelog update kiya

## Merge Ka Tarika
- Feature -> develop: Squash Merge
- develop -> main: Merge Commit, Release ke time, Team Lead karega
- hotfix -> main + develop: Dono me merge hoga
