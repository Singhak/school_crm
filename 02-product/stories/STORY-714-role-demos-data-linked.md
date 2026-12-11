# STORY-714 - Role Demos Data-Linked - P0
## Epic 07 - Audit: Switching roles still shows "Demo Admin", Teacher no classes, Parent cannot inspect child

### As a
Demo Evaluator / School Owner

### I Want
To login as a real Teacher / Parent / Receptionist and see their real data, so demo feels real.

### So That
Demo me Role badalne par Data bhi badle, sirf Menu nahi.

## Acceptance Criteria
1. Demo Login Page par 6 alag Login Buttons hon: Receptionist Ritu, Teacher Priya, Parent Anil, Accountant Suresh, Principal Meena, Owner Rajesh
2. Teacher login (Priya Sharma) -> Upar "Priya Sharma - Teacher" dikhe, Class 5-A dikhe, Aarav / Ananya / Vikash dikhen, "No assigned classes" nahi dikhe
3. Parent login (Anil Singh) -> Upar "Anil Singh - Parent" dikhe, Aarav dikhe, Aarav par click karo toh Attendance / Fees / Homework khule
4. Receptionist login (Ritu Verma) -> Upar "Ritu Verma - Receptionist" dikhe, Enquiries + Follow-ups dikhen
5. Role badalne par "Demo Admin" kabhi nahi dikhna chahiye, Header me Session User ka naam aana chahiye
6. Demo Login ko Prod me disable karo - ENV ENABLE_DEMO_LOGIN=false par Demo Buttons mat dikhao

## Files
- server/seed/demoSeed.js - 6 Demo Users banao (712 ke Seed me add karo)
- client/src/pages/Login.jsx - Demo Login Buttons
- server/features/auth/ - POST /api/auth/demo-login
- client/src/components/Header.jsx - Hardcoded "Demo Admin" hatao, Session User ka naam dikhao
- client/src/pages/TeacherDashboard.jsx - Assigned Classes Seed se aani chahiye
- client/src/pages/ParentDashboard.jsx - Children Seed se aane chahiye, Inspect hona chahiye

## API
- POST /api/auth/demo-login - Body: { role } -> Demo User ka Token dega, Password mat mango, Demo ke liye hi hai
