Role: Builder Agent.

Context:
- Story: 02-product/stories/STORY-102-enquiry-list.md
- Skill: 05-skills/skill-enquiry/SKILL.md + 05-skills/skill-ui-form/SKILL.md
- Tech: 07-context/tech-context.md - Stack MERN, UI React, DB Docker Mongo
- Data Model: 02-product/data-model-epic01.md
- Existing Code: features/enquiry/ - Isme pehle se Enquiry ka code hai, usko Delete mat karo, sirf Add karo

Branch: feature/STORY-102-enquiry-list - develop se bani hai, isi par kaam karo

DB - Docker + Model Rule:
- DB Local me Docker se chalega, docker compose up -d karke, .env se MONGODB_URI lena hai
- Enquiry Model me sirf apne Field Add karne hain, dusre ke Field ko Delete / Rename mat karna
- Apne Field ke liye alag Migration File banao: migrations/002-add-enquiry-followup.js
- Tumhare Field hain: status, followUpDate, nextFollowUpDate, assignedTo, followUpRemark
- Agar Field pehle se hai to dobara Add mat karo, usi ko Use karo

Task Part 1 - Backend:
- GET /api/enquiries?search=&status=&followup= - List + Search + Filter
- GET /api/enquiries/:id - Ek Enquiry ka Detail
- PATCH /api/enquiries/:id/followup - Follow-up Date + Remark Update

Task Part 2 - UI - Isko Mat Chhodna:
- UI Vanilla HTML me mat banao, React me banao
- UI public/ me mat banao, src/ me banao
- File: src/pages/EnquiryList.jsx me List Page banao
- Component: src/components/EnquiryCard.jsx, src/components/SearchBar.jsx me banao
- Service: src/services/enquiryService.js se API Call karo, Direct fetch mat karo
- Page me dikhe: Search Box, Status Filter - New / Follow-up / Admitted / Rejected, Follow-up Date Filter, List
- Card me dikhe: Student Naam, Class, Mobile, Follow-up Date, Status, Follow-up Button
- Mobile par 1 Column, Desktop par 2 Column
- Save par Button Disable ho, dobara click se Duplicate na bane

Constraints:
- public/ me UI mat banao
- Dummy Data mat dalo
- FDR ke bahar ka Feature mat banao
- Backend API ko UI se alag rakho

Acceptance:
- Eval: 09-evals/epic01/golden-tests-STORY-102.md ke saare Test Pass hone chahiye
- Docker se Data aana chahiye, Hardcoded List nahi
- Enquiry Model ke purane Field tootne nahi chahiye, TASK-101 wala Form abhi bhi chalna chahiye

UI Guideline:
- File: 11-design/ui-guidelines.md follow karo
- CSS: React + Tailwind CSS, public/ me mat banao
- Color: Primary Blue #1E40AF, Secondary Amber #F59E0B, Error Red #DC2626, apna color mat banao
- Component: Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me

Output: Files Changed + Eval Result + docker ps ka Screenshot