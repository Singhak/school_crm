# STORY-501 - Exam Setup
## Epic 05 - Exam

### As a
School Admin

### I Want
To create Exam with subjects and total marks, so that Marks Entry can use same Exam.

### So That
- Har Class ka Exam ek jagah ho
- Har Subject ka Total Marks fixed ho
- Marks Entry me baar-baar Total nahi puchna pade

## Acceptance Criteria
1. Create Exam Form: Exam Naam (Required), Class (Required), Academic Year, Exam Date, Subjects List - Subject Naam + Total Marks
2. Subject Add karo, Har Subject ka Total Marks >0 hona chahiye, 0 ya Negative -> Error: "Total Marks 0 se zyada hona chahiye"
3. Duplicate Exam blocked: Same Naam + Same Class + Same Year dobara -> Error: "Ye Exam pehle se hai"
4. Exam List: Filter by Class, Year, Search by Naam
5. Exam Detail: Naam, Class, Date, Subjects, Status Draft / Published
6. Edit Exam: Draft me hi Edit kar sakte hain, Published Exam Edit nahi kar sakte -> Error: "Published Exam Edit nahi kar sakte"
7. Empty State: Icon + "Koi Exam nahi hai" + Create Exam Button

## Out of Scope
- Marks Entry - STORY-502
- Result - STORY-503
- Publish - STORY-504
- Correction - STORY-505

## Data Model
- New: Exam - name, className, academicYear, examDate, subjects [{subject, totalMarks}], status
- Do NOT modify Student / Fee / Attendance / Teacher models
- Migration: server/migrations/016-create-exam.js

## UI
- File: client/src/pages/ExamList.jsx
- Component: client/src/components/ExamCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/exams
- GET /api/exams?class=&year=
- GET /api/exams/:id
- PUT /api/exams/:id
