# STORY-708 - Multi-Role - 1 Aadmi, 2 Roles, 1 Login
## Epic 07 Add-on - 701-705 DONE Hai, Ye Uske Baad Ka Kaam Hai

### As a
School Owner / Principal

### I Want
To give 1 User 2 Roles in 1 Login, so chhote School me 1 aadmi 2 kaam kar sake bina 2 Login ke.

### So That
- Principal + Accountant ek hi Login se dono kaam kare
- Teacher + Receptionist ek hi Login se dono kaam kare

## Acceptance Criteria
1. User Detail me Extra Roles: Owner / Principal User Detail khole -> Extra Roles Select kare -> Accountant / Receptionist / Teacher me se 1-2 chun sake -> Save
2. Principal + Accountant wale User ko Sidebar me Principal Dashboard + Fees Collect dono dikhe, Dono kaam kar sake
3. Teacher + Receptionist wale User ko Sidebar me Homework + Enquiry dono dikhe
4. Extra Role hatane par us Role ka Page gayab ho jaye, Data delete nahi hoga, Primary Role rahega
5. Teacher khud apna Extra Role nahi le sakta -> 403, Sirf Owner / Principal de sakta hai
6. Primary Role kabhi nahi badlega Extra Role se, Primary Role sirf Owner badlega
7. Login 1 hi rahega, 2 Login nahi banega, /auth/me me role + extraRoles dono aayenge

## Out of Scope
- Owner + Principal Split - STORY-706
- Accountant + Receptionist - STORY-707

## Data Model
- Uses User from 701-705, Add field extraRoles: [String] - Default [], Values: Accountant / Receptionist / Teacher / Principal / Owner
- Do NOT create new User model, Do NOT delete User data
- Migration: server/migrations/026-add-extraRoles.js

## UI
- File: client/src/pages/UserDetail.jsx - Extra Roles Section, client/src/components/Sidebar.jsx - extraRoles ke hisab se Menu dikhega
- Guideline: 11-design/ui-guidelines.md V3 Premium, Standard English Only

## API
- POST /api/users/:id/extra-roles - Owner / Principal only
- DELETE /api/users/:id/extra-roles/:role - Owner / Principal only
- GET /api/auth/me - role + extraRoles aaye
