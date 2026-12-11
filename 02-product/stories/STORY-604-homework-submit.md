# STORY-604 - Homework Submit + Teacher Check
## Epic 06 - Dashboard

### As a
Student / Parent + Teacher

### I Want
To submit Homework and get it checked by Teacher, so Teacher knows who did Homework.

### So That
- Homework submit ka record rahe
- Teacher check kar sake
- Pending wale dikhen

## Acceptance Criteria
1. Submit Form: Homework Select (auto), Student Select, Submit Text, Submit Link (Optional), Submit Button
2. One Submission per Student per Homework: Duplicate Submit -> Error: "Homework pehle se Submit ho chuka hai"
3. Submit ke baad Student Edit nahi kar sakta -> Error: "Submit ke baad Edit nahi kar sakte"
4. Teacher Check: Submission List me Check Button, Remark, Marks (Optional), Status Submitted -> Checked
5. Teacher Check ke baad Student Submit nahi kar sakta -> Error: "Checked Homework par Submit nahi kar sakte"
6. Submission List: Student Naam, Submit Date, Status - Submitted / Checked, Remark
7. Overdue Homework par bhi Submit allowed hai, par Overdue Badge dikhe

## Out of Scope
- Homework Assign - STORY-603
- Notification - STORY-605

## Data Model
- New: HomeworkSubmission - homeworkId, studentId, submitText, submitLink, submittedAt, status, remark, marks
- Uses Homework from 603, do NOT modify Homework / Student models
- Migration: server/migrations/021-create-homework-submission.js

## UI
- File: client/src/pages/HomeworkDetail.jsx
- Component: client/src/components/HomeworkSubmissionCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/homework/:id/submit
- GET /api/homework/:id/submissions?studentId=
- PUT /api/homework/submission/:id/check
