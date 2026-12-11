# STORY-711 - Parent Dashboard Role Fix - P0
## Epic 07 + Epic 06 - Audit Finding: Parent sees school-wide totals, admissions, fee payments

### As a
Parent

### I Want
To see only my child's attendance, fees, homework, notices, results, so I don't see school data.

### So That
Role Matrix promise works, Privacy bhi rahe, Demo me bhi sahi dikhe.

## Acceptance Criteria
1. Parent Dashboard me School Totals, Recent Admissions, All Fee Payments nahi dikhne chahiye - Ye components hatao
2. Parent ko dikhe: My Children, Har Bachche ka Attendance %, Fees Due / Paid, Homework (aaj ka), Notices, Results (last exam)
3. Agar 2 bachche hain toh upar Child Switcher dropdown dikhe: Aarav / Ananya
4. Backend: GET /api/parent/children -> Sirf us Parent ke linked Students, School ke saare Students mat bhejo
5. Backend: GET /api/parent/child/:studentId/* -> Check karo student.parentId === req.user.id, nahi hai toh 403, URL badal kar dusre Bachche ka data na khule
6. Backend: School-wide APIs /api/dashboard/school, /api/fees/all ko Parent role se block karo - Sirf Frontend chhupana kaafi nahi hai
7. Menu: Parent ko sirf Dashboard, My Children, Attendance, Fees (View), Homework, Notices, Results, Profile dikhe - Admission, Fees Collection, Attendance Mark, Reports mat dikhao

## Out of Scope
- Admissions Capture - STORY-710
- Seed Data - STORY-712
- Role Menu for other roles - STORY-713 (Parent menu iska part hai, lekin baaki roles 713 me hain)

## Files
- client/src/pages/ParentDashboard.jsx - School-wide components hatao
- server/features/parent/ - Parent APIs, 403 check lagao
- client/src/components/Sidebar.jsx - Parent menu filter karo

## API
- GET /api/parent/children
- GET /api/parent/child/:studentId/attendance
- GET /api/parent/child/:studentId/fees
- GET /api/parent/child/:studentId/homework
- GET /api/parent/child/:studentId/results
- GET /api/parent/child/:studentId/notices
