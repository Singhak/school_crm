Role: Builder Agent.

Context:
- Story: 02-product/stories/STORY-105-student-detail.md
- Skill: 05-skills/skill-admission/SKILL.md + 05-skills/skill-ui-form/SKILL.md
- Tech: 07-context/tech-context.md - Stack MERN, UI React + Tailwind, DB Docker Mongo
- UI Guideline: 11-design/ui-guidelines.md
- Existing Code: client/ me Frontend hai, server/ me Backend hai, isko mat mix karo

Branch: feature/STORY-105-student-detail - develop se bani hai

DB + Docker:
- DB Docker se chalega, docker compose up -d, .env se MONGODB_URI
- Student Model me naya Field Add mat karo, sirf jo hai usko Update karo
- Student ke liye alag Migration mat banao, Update API se kaam hoga
- Admission Model ko mat chhedo

Task Part 1 - Backend - server/ me:
- GET /api/students/:id - Ek Student ka Detail + uski Admission Detail
- PUT /api/students/:id - Student Edit - Naam, Class, Section, Mobile, Address Update
- GET /api/admissions/:id/slip - Admission Slip ke liye Data
- File: server/features/student/student-controller.js, student-routes.js me banao
- Validator: server/features/student/student-validator.js me Mobile, Class ka check karo

Task Part 2 - UI - client/ me, public/ me mat banao:
- File: client/src/pages/StudentDetail.jsx me Detail Page banao
- File: client/src/pages/StudentEdit.jsx me Edit Form banao
- File: client/src/components/StudentCard.jsx me Card banao
- Service: client/src/services/studentService.js se API Call karo
- Student List se kisi Student par click karne se Detail Page khule
- Detail Page me dikhe: Student Naam, Admission No, Class, Section, Roll No, Mobile, Parent Naam, Admission Date, Status - Active / Left
- Edit Button par click karne se Edit Form khule, purana Data pehle se bhara hua aaye
- Admission Slip Button par click karne se Print jaisa Slip dikhe: School Naam, Student Naam, Class, Admission No, Date, Signature wali jagah
- UI Guideline: Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me, Primary Blue #1E40AF, Mobile 1 Column, Desktop 2 Column

Constraints:
- client/ me Backend mat likho, server/ me UI mat likho
- Enquiry Model ko mat chhedo
- Dummy Data mat dalo
- FDR ke bahar ka Feature mat banao

Acceptance:
- Eval: 09-evals/epic01/golden-tests-STORY-105.md ke Test Pass hone chahiye
- Student Edit karne par List me bhi naya Data dikhna chahiye
- Admission Slip Print Preview me dikhni chahiye
- Docker se Data aana chahiye

Commit Rule:
- Format: [STORY-105] type: message
- Example: [STORY-105] feat: student detail and edit banaya

Output: Files Changed + Eval Result