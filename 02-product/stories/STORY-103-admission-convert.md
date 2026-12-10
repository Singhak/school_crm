# STORY-103: Admission Convert + Student Profile
Epic: EPIC-01 Admission | Priority: Must Have | Status: Ready
Assignee: Dev B | Branch: feature/STORY-103-admission

## Goal
Enquiry se 1 click me Admission ho, dobara data type na karna pade.

## User Flow
1. Enquiry List me Enquiry kholo.
2. Convert to Admission button dabao.
3. Student Form khulega, naam aur phone auto bhara hoga.
4. Baaki details bhare: Section, Roll No, Guardian, Address, Category, Blood Group.
5. Save kare - Student ban jaye, Admission No auto ban jaye.
6. Enquiry ka status auto Admitted ho jaye.

## Features - Is Story Me 3 Feature
### F-103-1: Convert to Admission Button
Rule: Sirf New, Follow-up, Visited wali enquiry se Convert hoga. Lost wali se nahi hoga.

### F-103-2: Student Profile Auto Fill
Rule: Enquiry se naam, DOB, Gender, Class, Parent Naam, Mobile auto aayega.
Rule: Dobara type nahi karna padega.

### F-103-3: Admission No Auto Generate
Rule: Admission No auto banega, jaise ADM-2026-001, ADM-2026-002.
Rule: Admission No kabhi duplicate nahi hoga.
Rule: Ek Student ka ek hi Active Admission hoga.

## Rules
- Section ke bina Student save nahi hoga.
- Admission ke baad Enquiry dobara Convert nahi hogi.

## Acceptance
- Test 1: Convert par naam aur phone auto aaye.
- Test 2: Admission No auto bane, duplicate na ho.
- Test 3: Lost enquiry se Convert karne par error aaye.
- Test 4: Admission ke baad Enquiry ka status Admitted dikhe.

## Do Not Build
- Fees ka full module mat banao, sirf Admission entry hogi.
- TC mat banao, wo Epic 02 me hai.

## Files Developer Ko Deni Hai
- Story File: Ye file
- Task Files: TASK-103-1, TASK-103-2
- Prompt Files: PROMPT-TASK-103-1, PROMPT-TASK-103-2
- Skill: skill-admission
- Eval: golden-tests-STORY-103.md
