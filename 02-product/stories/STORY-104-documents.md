# STORY-104: Documents
Epic: EPIC-01 Admission | Priority: Must Have | Status: Ready
Assignee: Dev B | Branch: feature/STORY-104-documents

## Goal
Student ke documents ek jagah rahe, kaunsa pending hai pata chale.

## User Flow
1. Student Profile kholo.
2. Documents section me jao.
3. Birth Certificate, Aadhar, TC, Photo upload karo.
4. Pending Document list me dekho kaunsa bacha hai.

## Features - Is Story Me 2 Feature
### F-104-1: Document Upload
Rule: Photo, PDF, JPG allowed hai. File size 5 MB se zyada nahi hoga.
Rule: Har document ka naam, upload date, kisne upload kiya - log me rahega.

### F-104-2: Pending Document List
Rule: Kaunsa document pending hai, wo Student List me Pending likha dikhega.
Rule: Saare documents aane par Pending hat jayega.

## Rules
- Document delete nahi hoga, sirf Replace hoga.
- Galat file type upload karne par error aayega.

## Acceptance
- Test 1: 5 MB se badi file par error aaye.
- Test 2: Galat file type par error aaye.
- Test 3: Pending list me sahi pending document dikhe.
- Test 4: Saare document upload ke baad Pending hat jaye.

## Do Not Build
- Document Verification mat banao.
- Aadhar Verify API mat banao.

## Files Developer Ko Deni Hai
- Story File: Ye file
- Task File: TASK-104-1
- Prompt: PROMPT-TASK-104-1
- Skill: skill-admission
- Eval: golden-tests-STORY-104.md
