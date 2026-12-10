Role: Builder Agent.

Context:
- Story: 02-product/stories/STORY-203-due-reminder.md
- Skill: 05-skills/skill-fees/SKILL.md + 05-skills/skill-notification/SKILL.md + 05-skills/skill-ui-form/SKILL.md
- Tech: 07-context/tech-context.md - Stack MERN, UI React + Tailwind, DB Docker Mongo
- UI Guideline: 11-design/ui-guidelines.md
- Existing Code: client/ me Frontend, server/ me Backend, Fee Structure + Fee Payment pehle se bana hua hai

Branch: feature/STORY-203-due-reminder - develop se bani hai

DB + Docker:
- DB Docker se chalega, docker compose up -d, .env se MONGODB_URI
- Naya Model banao: server/features/fees/fee-reminder-model.js
- FeeReminder me Field: studentId, feeStructureId, dueAmount, message, channel - WhatsApp, status - Sent / Failed, sentAt, sentBy
- Student / FeeStructure / FeePayment Model ko mat badlo
- Migration File banao: server/migrations/006-create-fee-reminder.js

Task Part 1 - Backend - server/ me:
- GET /api/fees/due?class=&minDue= - Due List - Sirf Due wale Student
- POST /api/fees/reminder/:studentId - Ek Student ko Reminder bhejo
- POST /api/fees/reminder/bulk - Sab Due wale ko Reminder bhejo, Max 50 ek baar me
- GET /api/fees/reminder/history?studentId= - History
- File: server/features/fees/fee-reminder-controller.js, fee-reminder-routes.js, fee-reminder-validator.js
- Rule: Due 0 hai toh Reminder mat bhejo, Ek din me ek Student ko 1 Reminder hi bhejo, MVP me Real WhatsApp API mat jodo, Log + DB me save karo

Task Part 2 - UI - client/ me, public/ me mat banao:
- File: client/src/pages/FeeDueList.jsx me Due List Page banao
- File: client/src/components/DueCard.jsx me Card banao
- Service: client/src/services/feeService.js + notificationService.js se API Call karo
- Page me dikhe: Search - Naam / Admission No, Filter - Class wise, Har Card me Student Naam, Class, Mobile, Total Fee, Paid, Due, Last Reminder Date, Reminder Button
- Upar Bulk Reminder Button hoga
- Reminder bhejne par Button Disable + Success Green me: Reminder bhej diya
- UI Guideline: Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me, Primary Blue #1E40AF, Mobile 1 Column, Desktop 2 Column

Constraints:
- client/ me Backend mat likho, server/ me UI mat likho
- Student / FeeStructure Model mat chhedo
- Dummy Data mat dalo
- Real WhatsApp API abhi mat jodo

Acceptance:
- Eval: 09-evals/epic02/golden-tests-STORY-203.md ke Test Pass hone chahiye
- Due List me sirf Due wale dikhne chahiye, Due 0 wale nahi
- Ek din me doosri baar Reminder bhejne par Error: Aaj Reminder pehle hi bheja gaya hai
- Docker se Data aana chahiye

Commit Rule:
- Format: [STORY-203] type: message
- Example: [STORY-203] feat: due list and reminder banaya

Output: Files Changed + Eval Result