Role: Builder Agent.

Context:
- Story: 02-product/stories/STORY-204-collection-report.md
- Skill: 05-skills/skill-fees/SKILL.md + 05-skills/skill-ui-form/SKILL.md
- Tech: 07-context/tech-context.md - Stack MERN, UI React + Tailwind, DB Docker Mongo
- UI Guideline: 11-design/ui-guidelines.md
- Existing Code: client/ me Frontend, server/ me Backend, Fees ka saara kaam pehle se bana hua hai

Branch: feature/STORY-204-collection-report - develop se bani hai

DB + Docker:
- DB Docker se chalega, docker compose up -d, .env se MONGODB_URI
- Naya Model mat banao, FeePayment + FeeStructure se hi Report banegi
- Student / FeeStructure / FeePayment Model ko mat badlo

Task Part 1 - Backend - server/ me:
- GET /api/fees/report/summary?from=&to= - Summary - Total Collection, Total Due, Total Students, Paid Count, Due Count
- GET /api/fees/report/daily?date= - Aaj ki Collection List
- GET /api/fees/report/class-wise - Class wise Collection - Class 1 me kitni aayi, Class 2 me kitni aayi
- GET /api/fees/report/mode-wise - Mode wise - Cash kitna, UPI kitna, Card kitna
- File: server/features/fees/fee-report-controller.js, fee-report-routes.js

Task Part 2 - UI - client/ me, public/ me mat banao:
- File: client/src/pages/FeeReport.jsx me Report Page banao
- File: client/src/components/ReportCard.jsx me Card banao
- Service: client/src/services/feeService.js se API Call karo
- Page me dikhe: Date Filter - From / To, 4 Card upar - Total Collection, Total Due, Paid Students, Due Students, Neeche Class wise Table, Mode wise Table - Cash / UPI / Card
- UI Guideline: Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me, Primary Blue #1E40AF, Mobile 1 Column, Desktop 2 Column

Constraints:
- client/ me Backend mat likho, server/ me UI mat likho
- Koi Model mat badlo
- Dummy Data mat dalo
- FDR ke bahar ka Feature mat banao

Acceptance:
- Eval: 09-evals/epic02/golden-tests-STORY-204.md ke Test Pass hone chahiye
- Aaj ki Collection sahi dikhni chahiye
- Class wise Total ka Sum, Total Collection se match hona chahiye
- Docker se Data aana chahiye

Commit Rule:
- Format: [STORY-204] type: message
- Example: [STORY-204] feat: collection report banaya

Output: Files Changed + Eval Result