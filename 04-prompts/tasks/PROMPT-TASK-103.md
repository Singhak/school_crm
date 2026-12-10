Role: Builder Agent.

Context:
- Story: 02-product/stories/STORY-103-admission.md
- Skill: 05-skills/skill-admission/SKILL.md + 05-skills/skill-ui-form/SKILL.md
- Tech: 07-context/tech-context.md - Stack MERN, UI React, DB Docker Mongo
- Data Model: 02-product/data-model-epic01.md
- Existing Code: features/enquiry/ - Iska Model mat badlo, sirf Status Update kar sakte ho

Branch: feature/STORY-103-admission - develop se bani hai, isi par kaam karo

DB - Docker + Naya Model Rule:
- DB Local me Docker se chalega, docker compose up -d karke, .env se MONGODB_URI lena hai
- Enquiry Model me koi naya Field Add mat karo, Enquiry Model ko mat chhedo
- Naya Model banao: features/admission/admission-model.js + features/student/student-model.js
- Admission Model me enquiryId se Enquiry se Link karo, Enquiry ka Data Copy mat karo
- Apne Model ke liye alag Migration File banao: migrations/003-create-admission-student.js
- Admission hone par Enquiry ka status sirf "Admitted" karo, Enquiry Delete mat karo

Task Part 1 - Backend:
- POST /api/admissions/from-enquiry/:enquiryId - Enquiry se Admission banao
- GET /api/admissions/:id - Ek Admission ka Detail
- GET /api/students?search= - Student List
- Admission me Field: Admission No Auto Generate, Class, Section, Roll No, Admission Date, Fee Plan

Task Part 2 - UI - Isko Mat Chhodna:
- UI Vanilla HTML me mat banao, React me banao
- UI public/ me mat banao, src/ me banao
- File: src/pages/AdmissionForm.jsx me Admission Form banao
- File: src/pages/StudentList.jsx me Student List banao
- Component: src/components/AdmissionCard.jsx me banao
- Service: src/services/admissionService.js se API Call karo
- Enquiry List se "Convert To Admission" Button par click karne se Admission Form khule, Enquiry ka Naam, Mobile, Class pehle se bhara hua aaye
- Admission No Auto dikhe, User khud se na bhare
- Mobile par 1 Column, Desktop par 2 Column
- Admission Save hone par Enquiry List me uska Status "Admitted" dikhe

Constraints:
- public/ me UI mat banao
- Enquiry Model ko mat badlo
- Dummy Data mat dalo
- FDR ke bahar ka Feature mat banao

Acceptance:
- Eval: 09-evals/epic01/golden-tests-STORY-103.md ke saare Test Pass hone chahiye
- Enquiry se Admission banne par Student List me Entry aani chahiye
- Enquiry Delete nahi honi chahiye, sirf Status badalna chahiye
- Docker se Data aana chahiye
UI Guideline:
- File: 06-design/ui-guidelines.md follow karo
- CSS: React + Tailwind CSS, public/ me mat banao
- Color: Primary Blue #1E40AF, Secondary Amber #F59E0B, Error Red #DC2626, apna color mat banao
- Component: Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me

Output: Files Changed + Eval Result + docker ps ka Screenshot