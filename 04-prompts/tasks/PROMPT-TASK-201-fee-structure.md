Role: Builder Agent.

Context:
- Story: 02-product/stories/STORY-201-fee-structure.md
- Skill: 05-skills/skill-fees/SKILL.md + 05-skills/skill-ui-form/SKILL.md
- Tech: 07-context/tech-context.md - Stack MERN, UI React + Tailwind, DB Docker Mongo
- UI Guideline: 11-design/ui-guidelines.md
- Existing Code: client/ me Frontend hai, server/ me Backend hai, isko mat mix karo
- Existing Model: Student Model ko mat chhedo

Branch: feature/STORY-201-fee-structure - develop se bani hai

DB + Docker:
- DB Docker se chalega, docker compose up -d, .env se MONGODB_URI
- Naya Model banao: server/features/fees/fee-structure-model.js
- FeeStructure me Field: className, academicYear, feeItems [{ name, amount, type }], totalAmount, isActive
- Student / Admission Model ko mat badlo
- Migration File banao: server/migrations/004-create-fee-structure.js

Task Part 1 - Backend - server/ me:
- POST /api/fees/structure - Naya Fee Structure banao
- GET /api/fees/structure?class=&year= - List
- GET /api/fees/structure/:id - Ek Structure ka Detail
- PUT /api/fees/structure/:id - Structure Edit
- File: server/features/fees/fee-structure-controller.js, fee-structure-routes.js, fee-structure-validator.js

Task Part 2 - UI - client/ me, public/ me mat banao:
- File: client/src/pages/FeeStructure.jsx me Fee Structure Page banao
- File: client/src/components/FeeStructureCard.jsx me Card banao
- Service: client/src/services/feeService.js se API Call karo
- Page me dikhe: Class Select, Year Select, Fee Items List - Tuition, Admission, Exam, Transport, Har Item ka Amount Input, Total Auto Calculate
- Add Item Button se naya Fee Item add ho
- Mobile 1 Column, Desktop 2 Column
- UI Guideline: Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me, Primary Blue #1E40AF

Constraints:
- client/ me Backend mat likho, server/ me UI mat likho
- Student Model mat chhedo
- Dummy Data mat dalo
- FDR ke bahar ka Feature mat banao

Acceptance:
- Eval: 09-evals/epic02/golden-tests-STORY-201.md ke Test Pass hone chahiye
- Class 1 ka Fee Structure bana kar List me dikhna chahiye
- Total Amount Auto Calculate hona chahiye
- Docker se Data aana chahiye

Commit Rule:
- Format: [STORY-201] type: message
- Example: [STORY-201] feat: fee structure banaya

Output: Files Changed + Eval Result