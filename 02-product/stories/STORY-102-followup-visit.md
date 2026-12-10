# STORY-102: Follow-up + Visit
Epic: EPIC-01 Admission | Priority: Must Have | Status: Ready
Assignee: Dev A | Branch: feature/STORY-102-followup

## Goal
Har enquiry ka follow-up time par ho, koi enquiry bhooli na jaye.

## User Flow
1. Subah Admin Today Follow-up List khole.
2. Jis parent ko call karna hai, usko call kare.
3. Call ke baad Remark likhe - mandatory.
4. Next Follow-up Date lagaye.
5. Parent visit par aaye to Visited mark kare.
6. Admission nahi hua to Lost kare, Reason ke saath.

## Features - Is Story Me 3 Feature
### F-102-1: Today Follow-up List
Rule: Aaj ki date wali enquiry subah list me dikhegi.
Rule: Overdue wali enquiry alag red me dikhegi.

### F-102-2: Visit Schedule
Rule: Visit Date mark hogi.
Rule: Visit ke baad bhi Next Follow-up Date lagegi.

### F-102-3: Lost Reason
Rule: Lost karne par Reason mandatory hai: Fees Zyada, Distance, Seat Nahi, Dusre School Me Gaya, Phone Nahi Utha.
Rule: Bina Reason ke Lost nahi hoga.

## Rules
- Remark ke bina Follow-up save nahi hoga.
- Follow-up Date aaj se pehle ki nahi hogi.

## Acceptance
- Test 1: Today list me sirf aaj wali enquiry dikhe.
- Test 2: Remark ke bina save karne par error aaye.
- Test 3: Lost bina Reason ke na ho.
- Test 4: Overdue enquiry red me dikhe.

## Do Not Build
- Auto Call mat banao.
- SMS Reminder is Story me mat banao, wo Epic 03 me hai.

## Files Developer Ko Deni Hai
- Story File: Ye file
- Task Files: TASK-102-1, TASK-102-2
- Prompt: PROMPT-TASK-102-1
- Skill: skill-enquiry
- Eval: golden-tests-STORY-102.md
