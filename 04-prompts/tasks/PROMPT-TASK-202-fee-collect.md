Role: Builder Agent.

Context:
- Story: 02-product/stories/STORY-202-Fee-Collect.md
- Skill: 05-skills/skill-fees/SKILL.md + 05-skills/skill-ui-form/SKILL.md
- Tech: 07-context/tech-context.md - Stack MERN, UI React + Tailwind, DB Docker Mongo
- UI Guideline: 11-design/ui-guidelines.md (V2 Premium)
- Existing Code: client/ me Frontend, server/ me Backend, Fee Structure pehle se bana hua hai TASK-201 me

Branch: feature/STORY-202-fee-collect - develop se bani hai

DB + Docker:
- DB Docker se chalega, docker compose up -d, .env se MONGODB_URI
- Naya Model banao: server/features/fees/fee-payment-model.js
- FeePayment me Field: studentId, feeStructureId, amountPaid, paymentMode - Cash / UPI / Card, receiptNo Auto, paymentDate, remark, collectedBy
- Student ka Data FeePayment me Copy mat karo, sirf studentId rakho
- Due ko DB me store mat karo, hamesha Calculate karo: Total Fee - Paid (kabhi negative nahi)
- FeeStructure Model ko mat badlo, Student Model ko mat badlo
- Migration File banao: server/migrations/005-create-fee-payment.js
- Receipt No Duplicate nahi hona chahiye, Auto Generate hoga: REC-2026-0001 jaise

Task Part 1 - Backend - server/ me:
- GET /api/students/:id/fees - Student ka Fee Detail - Total Fee, Paid, Due (calculated)
- POST /api/fees/collect - Fee Collect karo - studentId, amountPaid, paymentMode, remark bhejo (Due turant kam hona chahiye)
- GET /api/fees/receipt/:id - Ek Receipt ka Data
- GET /api/fees/payments?studentId= - Payment History
- File: server/features/fees/fee-payment-controller.js, fee-payment-routes.js, fee-payment-validator.js
- Validator: amountPaid 0 se zyada hona chahiye, Due se zyada nahi hona chahiye (Error: "Due se zyada Fee nahi le sakte"), paymentMode Cash / UPI / Card hona chahiye
- Response Format: Success `{ success: true, data: {...} }`, Error `{ success: false, message: "..." }`

Task Part 2 - UI - client/ me, public/ me mat banao:
- File: client/src/pages/FeeCollect.jsx me Fee Collect Page banao
- File: client/src/components/Receipt.jsx me Receipt Component banao
- Service: client/src/services/feeService.js se API Call karo
- Page me dikhe: Student Search - Naam / Admission No se Search, Student Detail - Naam, Class, Total Fee, Paid, Due, aur Student ki Payment History
- Payment Form: Amount Input, Payment Mode Select - Cash / UPI / Card, Remark Input, Collect Button
- Collect par Receipt dikhe: School Naam, Student Naam, Class, Receipt No, Date, Amount, Payment Mode, Signature wali jagah, Print Button
- Due se zyada Amount dalne par Error: "Due se zyada Fee nahi le sakte", 0 ya negative Amount par Error
- UI Guideline: Sidebar 260px + Topbar 64px, Stats Cards upar, Input me Icon, Card Radius 16px, Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me, Primary Blue #1E40AF, Mobile 1 Column, Desktop 2 Column, Empty State (Icon + Title + Button), Failed to fetch nahi aana chahiye (Retry Button ke saath Error dikhao)

Constraints:
- client/ me Backend mat likho, server/ me UI mat likho
- FeeStructure / Student Model mat chhedo
- Due ko DB me store mat karo
- FeePayment row ko kabhi Delete mat karo
- Dummy Data mat dalo
- Receipt No Hardcode mat karo, Auto Generate karo

Acceptance:
- Eval: 09-evals/epic02/Golden-Tests-STORY-202.md ke saare Test Pass hone chahiye
- Student se Fee Collect karne par Due turant kam hona chahiye aur Payment History me Entry dikhni chahiye
- Receipt me sahi Amount + unique auto Receipt No aana chahiye
- Due se zyada, 0, ya negative Fee lene par Error aana chahiye aur DB me entry nahi banni chahiye
- Docker se Data aana chahiye

Commit Rule:
- Format: [STORY-202] type: message
- Example: [STORY-202] feat: fee collect and receipt banaya

Output: Files Changed + Eval Result