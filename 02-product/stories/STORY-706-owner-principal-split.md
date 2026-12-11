# STORY-706 - Owner + Principal Split - School Admin Ko Alag Karo
## Epic 07 Add-on - 701-705 DONE Hai, Ye Uske Baad Ka Kaam Hai

### As a
School Owner / Principal

### I Want
To have separate Owner and Principal Roles, so School Admin merged Role khatam ho jaye.

### So That
- Owner paisa dekhe, Principal padhai dekhe
- Dono ka kaam mix na ho

## Acceptance Criteria
1. School Admin Role khatam: Naya User banate waqt School Admin Option nahi dikhega, Sirf Owner / Principal / Teacher / Accountant / Receptionist / Parent dikhega
2. Owner Dashboard: /owner-dashboard - Total Fees Collected Today, Pending Fees, Total Students, Total Teachers, Present Today, Daily Collection Table, Approve Discount / Refund Button
3. Principal Dashboard: /principal-dashboard - Present Today, Absent Today, Teachers Present, Pending Leaves, Upcoming Exams, Pending Homework, Approve Leave / Notice / Exam Button
4. Owner ne Attendance Mark ki koshish ki -> 403 + Toast "You do not have access to this page."
5. Principal ne Fees Collect ki koshish ki -> 403 + Toast "You do not have access to this page."
6. Principal ne Fees Structure Edit ki koshish ki -> 403
7. Old School Admin Users Migrate: Old School Admin login kare toh usko ek baar Owner ya Principal chunna padega, Data delete nahi hoga, Admin se pooch kar migrate karo
8. Empty State: No Data -> Icon + "No data yet" + Button

## Out of Scope
- Accountant + Receptionist - STORY-707
- Multi-Role - STORY-708

## Data Model
- Uses User from 701-705, Add role values Owner / Principal, Remove SchoolAdmin from dropdown, Do NOT delete User data
- Migration: server/migrations/025-split-schooladmin-owner-principal.js - Old SchoolAdmin ko Owner ya Principal me migrate karo (Manual flag, Default Principal)

## UI
- File: client/src/pages/OwnerDashboard.jsx, client/src/pages/PrincipalDashboard.jsx
- Guideline: 11-design/ui-guidelines.md V3 Premium, Standard English Only

## API
- GET /api/owner/summary
- GET /api/principal/summary
- POST /api/admin/migrate-role (Owner only, 1 baar)
- GET /api/auth/me - role Owner / Principal aaye
