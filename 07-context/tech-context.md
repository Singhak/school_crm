# Tech Context
Stack: Web First, Responsive + PWA, MERN, Relational DB.
API: REST, JSON, Same Response Format.
DB: Relational, Migration se change hoga.
Auth: Role Based - Admin, Accountant, Teacher, Parent.
Naming:
- Files: kebab-case, jaise fees-collect.js
- API: /api/fees/collect
- DB Tables: snake_case, jaise fee_transactions
- Components: PascalCase
Folder Rules: Ek feature ka code ek folder me hoga. Common code common folder me hoga, har jagah copy paste nahi hoga.
Testing: Har feature ke saath unit test hoga. Har module ke saath golden test hoga.

UI Stack: React + Vite, src/pages + src/components, skill-ui-form Follow karo
DB Local: Docker se chalega, docker-compose.yml se, Local Install nahi
DB URI: .env se aayegi, Code me Hardcode nahi
Public Folder: UI ke liye public/ Use mat karo
UI Stack: React + Tailwind CSS
UI Guideline: 11-design/ui-guidelines.md follow karo, apne man se color mat chuno