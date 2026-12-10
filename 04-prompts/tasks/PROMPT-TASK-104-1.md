Role: Builder Agent.

Context:
- Tech: 07-context/tech-context.md - Stack MERN, UI React + Tailwind, DB Docker Mongo
- UI Guideline: 11-design/ui-guidelines.md
- Current Code: Abhi Frontend + Backend ek hi folder me mix hai

Branch: feature/STORY-104-restructure - develop se bani hai

DB + Docker:
- DB Docker se chalega, docker compose up -d, .env se MONGODB_URI lena hai
- Koi Model mat badlo, sirf file move karo

Task - Restructure Only, Naya Feature Mat Banao:
- Naya folder banao: client/ - Frontend ke liye, server/ - Backend ke liye
- Frontend ko client/src/ me move karo: App.jsx, main.jsx, components/, pages/, services/, styles/
- Backend ko server/ me move karo: index.js, config/, features/, middlewares/, migrations/
- public/ wali purani Vanilla UI delete karo: enquiry-form.js, index.html, styles.css
- Missing file banao: server/features/student/student-validator.js + client/src/services/studentService.js
- Import Path fix karo, koi Import tutna nahi chahiye
- client/ me alag package.json banao: React + Vite + Tailwind
- server/ me alag package.json banao: 【entity-Express¦canonical_name=Express】 + Mongoose + CORS
- Root package.json me likho: "dev": "concurrently client + server chalega"
- server/index.js me PORT 5000, CORS on, API http://localhost:5000/api par
- client/src/services/ me API Base URL .env se aayegi: VITE_API_URL=http://localhost:5000/api, Hardcode mat karo
- docker-compose.yml ko update karo, server ke liye Mongo wala hi rahega

Constraints:
- Koi Feature mat badlo, sirf file move karo
- Koi Model, Controller, Page ka Logic mat badlo
- Dummy Data mat dalo
- UI public/ me mat banao

Acceptance:
- client/ me npm run dev se UI khulni chahiye - http://localhost:5173
- server/ me npm run dev se API chalni chahiye - http://localhost:5000/api/enquiries
- Enquiry Form, Enquiry List, Admission Form, Student List - Teenon pehle jaise hi chalne chahiye
- Eval: Purane Golden Test 101, 102, 103 phir se Pass hone chahiye

Commit Rule:
- Format: [STORY-104] type: message
- Example: [STORY-104] refactor: client server alag kiya

Output: Files Moved List + Eval Result