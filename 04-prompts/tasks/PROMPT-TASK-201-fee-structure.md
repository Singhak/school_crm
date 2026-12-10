Role: Builder Agent.

Context:
- Story: 02-product/stories/STORY-201-Fee-Structure.md
- Skill: 05-skills/skill-fees/SKILL.md + 05-skills/skill-ui-form/SKILL.md
- Tech: 07-context/tech-context.md - Stack MERN, UI React + Tailwind, DB Docker Mongo
- UI Guideline: 11-design/ui-guidelines.md (V2 Premium)
- Existing Code: client/ me Frontend hai, server/ me Backend hai, isko mat mix karo
- Existing Model: Student Model ko mat chhedo

Branch: feature/STORY-201-fee-structure - develop se bani hai

DB + Docker:
- DB Docker se chalega, docker compose up -d, .env se MONGODB_URI
- Naya Model banao: server/features/fees/fee-structure-model.js
- FeeStructure me Field: className, academicYear, feeItems [{ name, amount, type }], totalAmount, isActive
  - type: monthly / yearly / one-time
  - totalAmount: Backend par feeItems ke sum se auto-calculate hoga, user nahi bharega
- Student / Admission Model ko mat badlo
- Migration File banao: server/migrations/004-create-fee-structure.js

Task Part 1 - Backend - server/ me:
- POST /api/fees/structure - Naya Fee Structure banao (Duplicate Class + Year block karo: "Fee Structure already exists for this Class + Year")
- GET /api/fees/structure?class=&year= - List
- GET /api/fees/structure/:id - Ek Structure ka Detail
- PUT /api/fees/structure/:id - Structure Edit (Purani Payments change nahi hongi, sirf future collections naye structure se hongi)
- File: server/features/fees/fee-structure-controller.js, fee-structure-routes.js, fee-structure-validator.js
- Validator: Har feeItem ka amount > 0 hona chahiye (Error: "Amount 0 se zyada hona chahiye"), type valid hona chahiye (monthly / yearly / one-time), duplicate Class + Year block karo
- Response Format: Success `{ success: true, data: {...} }`, Error `{ success: false, message: "..." }`

Task Part 2 - UI - client/ me, public/ me mat banao:
- File: client/src/pages/FeeStructure.jsx me Fee Structure Page banao
- File: client/src/components/FeeStructureCard.jsx me Card banao
- Service: client/src/services/feeService.js se API Call karo
- Page me dikhe: Class Select, Year Select, Fee Items List - Tuition, Admission, Exam, Transport, Annual, Har Item ka Amount Input, Type Select (monthly / yearly / one-time), Total Auto Calculate
- Add Item Button se naya Fee Item add ho
- Mobile 1 Column, Desktop 2 Column
- UI Guideline: Sidebar 260px + Topbar 64px, Stats Cards upar, Input me Icon, Card Radius 16px, Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me, Primary Blue #1E40AF, Empty State (Icon + Title + Button), Failed to fetch nahi aana chahiye (Retry Button ke saath Error dikhao)

Constraints:
- client/ me Backend mat likho, server/ me UI mat likho
- Student Model mat chhedo
- Duplicate Class + Year allow mat karo
- Structure Edit karne par purani Payments mat badlo
- Dummy Data mat dalo
- FDR ke bahar ka Feature mat banao

Acceptance:
- Eval: 09-evals/epic02/Golden-Tests-STORY-201.md ke saare Test Pass hone chahiye
- Class 1 ka Fee Structure bana kar List me dikhna chahiye
- Total Amount Auto Calculate hona chahiye
- Duplicate Class + Year aur Amount <= 0 par sahi Error aana chahiye
- Docker se Data aana chahiye

Commit Rule:
- Format: [STORY-201] type: message
- Example: [STORY-201] feat: fee structure banaya

Output: Files Changed + Eval Result