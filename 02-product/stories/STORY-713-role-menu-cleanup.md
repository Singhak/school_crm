# STORY-713 - Role Menu + Dashboard Cleanup - P1
## Epic 04 + Epic 07 - Audit Finding: Broad menu across roles, long dashboards, Teacher no classes

### As a
Teacher / Accountant / Receptionist

### I Want
To see only my menu and my dashboard, so I don't get confused.

### So That
Role Matrix demo me dikhe, Mobile par bhi kaam aasan lage.

## Acceptance Criteria
1. Menu Role se filter ho - client/src/components/Sidebar.jsx
   - Super Admin / Owner: Sab kuch
   - Principal: Sab kuch, Fees Collection nahi, Fees View only
   - Teacher: Dashboard, My Classes, Attendance, Homework, Marks, Notices - Admission, Fees Collection, Reports mat dikhao
   - Accountant: Dashboard, Fees, Receipts, Reports - Admission, Attendance Mark, Homework mat dikhao
   - Receptionist: Dashboard, Enquiries, Follow-ups, Visitors - Fees Collection, Marks mat dikhao
   - Parent: Dashboard, My Children, Attendance, Fees (View), Homework, Notices, Results - STORY-711 me bhi hai, yahan bhi confirm karo
2. Dashboard Top 4 Cards hi rakho
   - Teacher: My Classes (2), Today's Attendance Pending, Homework Pending, Notices
   - Accountant: Today's Collection, This Month Collection, Pending Dues, Receipts
3. Mobile: Cards 2-col grid, Dashboard 2 screen se zyada lamba na ho, Fixed Bottom Nav sirf 4 items: Home, Role Action (Enquiry / Fees / Classes), Notifications, Profile
4. Teacher ko Class 5-A dikhe - STORY-712 Seed se aayega, 712 ke baad hi 713 pass hoga

## Out of Scope
- Admissions Capture - STORY-710
- Parent Backend 403 - STORY-711
- Seed Data - STORY-712

## Files
- client/src/components/Sidebar.jsx - Menu filter karo
- client/src/pages/TeacherDashboard.jsx, AccountantDashboard.jsx - Top 4 Cards hi rakho
- client/src/components/MobileNav.jsx - Fixed Bottom Nav 4 items
