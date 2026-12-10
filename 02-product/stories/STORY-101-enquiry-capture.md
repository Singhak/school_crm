# STORY-101: Enquiry Capture
Epic: EPIC-01 Admission | Priority: Must Have | Status: Ready
Assignee: Dev A | Branch: feature/STORY-101-enquiry

## Goal
Koi bhi enquiry aaye, wo system me save ho, khoye nahi.

## User Flow
1. Admin / Principal Enquiry Form khole.
2. Student naam, DOB, Gender, Class, Parent naam, Mobile, Source bhare.
3. Follow-up Date dale - mandatory.
4. Save kare - Enquiry list me dikhe.

## Features - Is Story Me 3 Feature
### F-101-1: Enquiry Form
Fields: Student Naam*, DOB, Gender, Class Seeking*, Parent Naam*, Mobile* (10 digit), WhatsApp No, Source* (Walk-in, Phone, WhatsApp, Website, Referral, Banner), Previous School, Address, Remark.
Rule: * wale field ke bina save nahi hoga.

### F-101-2: Duplicate Mobile Check
Rule: Same mobile se dobara enquiry banegi to warning aayegi: Ye no pehle se hai, phir bhi banana hai kya?
Rule: Warning ke baad bhi bana sakte hai, par warning log me rahegi.

### F-101-3: Follow-up Date Mandatory
Rule: Follow-up Date ke bina Save button kaam nahi karega, error dikhega: Follow-up Date chahiye.
Rule: Follow-up Date aaj se pehle ki nahi ho sakti.

## Rules
- Mobile 10 digit ka hona chahiye, nahi to error.
- Class dropdown se aayegi, manual type nahi hoga.
- Source dropdown se aayega.

## Acceptance - Golden Tests
- Test 1: Bina Follow-up Date ke save karne par error aaye.
- Test 2: Mobile 9 digit dalne par error aaye.
- Test 3: Same mobile par warning aaye.
- Test 4: Sahi data par Enquiry list me dikhe.

## Do Not Build
- Bulk Enquiry Import mat banao.
- Online Form se auto Enquiry mat banao.
- WhatsApp se auto Enquiry mat banao.

## Files Developer Ko Deni Hai
- Story File: Ye file
- Task Files: TASK-101-1, TASK-101-2
- Prompt Files: PROMPT-TASK-101-1, PROMPT-TASK-101-2
- Skill: skill-enquiry
- Eval: golden-tests-STORY-101.md
