# TEACHER PERMISSION MATRIX + TEACHER VIEW + NOTIFICATION SCOPE FIX
## School CRM - FDR + Epic 04 / 06 / 07 Patch
## Date: 11 Dec 2026

> Ye Fix FDR ke 1 line ko poora Rule banata hai.
> Iske bina Teacher API se kisi bhi Class ko Notification bhej sakta tha.

---

## 1. AUDIT - Kya Tha, Kya Nahi Tha

### HAVE - FDR Me Tha (1 Line)
- FDR Section 2 Roles Table:
  - Teacher | Apni class ki attendance, homework, marks entry | Fees nahi dekh sakta, dusri class ka data nahi
  - Role check har page par hoga, URL badal kar dusre role ka page nahi khulega

### HAVE - Epic 04 Me Tha
- STORY-402: TeacherAssign - teacherId + className + subject + day + period
- Overlapping Assign blocked
- Teacher Profile, Attendance, Leave - Admin banata hai

### MISSING - Epic 04 / 06 / 07 Me Nahi Tha (GAP)
1. **Notification Scope Rule nahi tha:** STORY-705 me Teacher kisi bhi Class ko Notification bhej sakta tha, Assigned Class check nahi tha
2. **Homework Scope Rule nahi tha:** STORY-603 me Teacher koi bhi Class select karke Homework de sakta tha, Assigned Class check nahi tha
3. **Notice Scope Rule nahi tha:** STORY-602 me Notice sirf Admin ka tha, Teacher Notice bana sakta hai ya nahi, defined nahi tha
4. **Teacher View defined nahi tha:** Teacher login ke baad kya-kya dikhega, kis Page par kya Button hoga, koi alag Teacher Dashboard / Teacher View page nahi tha
5. **Class Teacher vs Subject Teacher ka farak nahi tha:** Class Teacher poori Class ko bhej sakta hai, Subject Teacher sirf apne Subject wali Class ko - ye defined nahi tha
6. **API Guard nahi tha:** Frontend me Dropdown se Class chhupane se kaam nahi chalega, Backend me bhi check hona chahiye - wo Eval me nahi tha

**Conclusion: FDR me intention tha, Epic me enforcement nahi tha. Ab is Fix se enforcement aa jayega.**

---

## 2. ROLE + PERMISSION MATRIX - Final Lock

| Feature | Super Admin (Infynetic) | School Admin / Principal | Teacher | Parent |
|---|---|---|---|---|
| Landing + Lead + Create School | YES - Create School | NO | NO | NO |
| Onboarding Wizard | NO - Sirf Link bhejega | YES - Apne School ka | NO | NO |
| Dashboard - Full School Stats | YES - All Schools | YES - Apne School ka | NO - Sirf Teacher View | NO - Sirf Parent View |
| Teacher Add / Assign / Inactive | NO | YES | NO - Sirf dekh sakta hai apna Assign | NO |
| Student Add / Edit / View All | NO | YES - All Classes | VIEW ONLY - Assigned Class ke Students hi | VIEW ONLY - Apna Baccha hi |
| Student - Other Class View | NO | YES | NO - Blocked, 403 | NO |
| Attendance - Mark | NO | YES - Kisi bhi Class ki | YES - Assigned Class ki hi | NO - Sirf dekh sakta hai apne Bacche ki |
| Attendance - Correction | NO | YES | NO - Request bhejega, Admin karega | NO |
| Fees - View / Collect / Reminder | NO | YES | NO - Fees Page hi nahi khulega | VIEW ONLY - Apne Bacche ki Fees hi |
| Exam - Setup / Publish | NO | YES | NO - Setup nahi | NO |
| Marks Entry | NO | YES - Correction | YES - Apne Subject + Assigned Class ke hi | NO - Sirf Result dekh sakta hai |
| Homework - Assign | NO | YES - Kisi bhi Class ko | YES - Assigned Class ko hi | NO |
| Homework - Check | NO | YES | YES - Assigned Class ki hi | NO |
| Notice - Create | NO | YES - All / Specific Class | YES - Assigned Class ko hi, Admin Approval ke baad (MVP: Direct, Log me Admin ko dikhega) | NO - Sirf dekh sakta hai |
| Notification - Send | NO | YES - All / Specific Class | YES - Assigned Class ko hi | NO - Sirf Receive karega |
| Notification - Receive | YES - System | YES | YES | YES |
| Leave - Apply / Approve | NO | YES - Approve | YES - Apply apni, Approve nahi | NO |
| Settings - School Profile | NO | YES | NO | NO |

### Hard Rule - Frontend + Backend Dono Me
- Frontend: Teacher ke Dropdown me sirf Assigned Classes dikhengi, baaki Classes dikhengi hi nahi
- Backend: API me bhi check hoga - agar Teacher ne Assigned Class ke bahar ki Class bheji toh Error 403
- Error Message (Standard English): "You can only send notification to your assigned classes."

---

## 3. TEACHER VIEW - Teacher Login Ke Baad Kya Dikhega

### Teacher Dashboard - /teacher-dashboard (NEW, STORY-704 + 705 me add karo)
- Top: Welcome, Aaj ki Classes (Timetable se), Present Today Count (Apni Classes ka)
- Cards: My Classes (2-3), My Students Count (Assigned Classes ka total), Pending Homework to Check, My Leave Balance / Status
- Bottom Nav Mobile: Home, My Classes, Attendance, Homework, More

### Teacher Ke Pages - Sirf Ye 7 Pages Khulenge

| Page | URL | Kya Kar Sakta Hai | Kya Nahi Kar Sakta |
|---|---|---|---|
| 1. Teacher Dashboard | /teacher-dashboard | Apni Classes, Aaj ka Timetable, Pending Homework dekhega | School ka Full Stats nahi dekhega |
| 2. My Classes | /teacher/my-classes | Assigned Classes ki List, Har Class me Students (Name, Roll No, Mobile nahi - Sirf Name + Roll No) | Other Class ke Students nahi dekhega |
| 3. My Timetable | /teacher/timetable | Apna Weekly Timetable - Day, Period, Class, Subject | Doosre Teacher ka Timetable nahi badlega |
| 4. Attendance | /teacher/attendance?class= | Assigned Class ki Attendance lega - Present / Absent / Late, Ek baar Submit ke baad Edit nahi | Other Class ki Attendance nahi lega, Fees nahi dekhega |
| 5. Homework | /teacher/homework | Assigned Class ko Homework dega, Check karega, Remark + Marks dega | Other Class ko Homework nahi dega |
| 6. Marks Entry | /teacher/marks | Apne Subject + Assigned Class ke Marks dalega, Max Marks se zyada nahi | Doosre Subject ke Marks nahi dalega, Result Publish nahi karega |
| 7. Notices + Notifications | /teacher/notices | Assigned Class ko Notice / Notification bhejega, History dekhega | All School ko Notice nahi bhejega, Fees Reminder nahi bhejega |
| 8. My Profile + Leave | /teacher/profile | Apna Profile dekhega, Leave Apply karega | Doosre Teacher ka Profile nahi dekhega, Leave Approve nahi karega |

### Teacher Ke Liye BLOCKED Pages - Khulne Par Kya Hoga
- /fees, /fees/* -> Redirect /teacher-dashboard + Toast "You do not have access to this page."
- /students?class=OtherClass -> 403 + Toast "You can only view your assigned classes."
- /admin, /settings -> Redirect /teacher-dashboard
- URL badal kar bhi nahi khulega - Backend Guard hi final hai

---

## 4. NOTIFICATION SCOPE RULE - Final Lock

### Rule 1 - Teacher Sirf Assigned Class Ko Bhejega
```
TeacherAssign Table se check karo:
- TeacherId = Logged-in Teacher
- ClassName = Notification me bheji gayi Class
- Agar match nahi -> 403 Error, DB me Entry mat banao
- Agar match hai -> Bhejo, DB me Entry banao, sentBy = TeacherId
```

### Rule 2 - Class Teacher vs Subject Teacher

| Teacher Type | Example | Notification Bhej Sakta Hai |
|---|---|---|
| Class Teacher | Class 5-A ka Class Teacher | Class 5-A ke saare Parents ko, kisi bhi Subject ka Notice |
| Subject Teacher | Class 5-A + 6-B me Maths padhata hai | Class 5-A + 6-B ke Parents ko, sirf Maths se related Notice / Homework |
| Admin / Principal | School Admin | Kisi bhi Class ko, All School ko bhi |

- MVP me Dono ko Assigned Class ka hi access milega, Subject check Phase 2 me
- Matlab: Subject Teacher bhi sirf apni Assigned Classes ko bhejega, baaki ko nahi

### Rule 3 - Homework + Notice Bhi Same Rule
- Homework: Teacher sirf Assigned Class ko Homework dega - STORY-603 me add karo
- Notice: Teacher sirf Assigned Class ko Notice bhejega - STORY-602 me add karo
- Attendance: Teacher sirf Assigned Class ki Attendance lega - STORY-301 me add karo (Epic 03 me bhi same gap tha)
- Marks: Teacher sirf Assigned Class + Apne Subject ke Marks dalega - STORY-502 me add karo

### Rule 4 - API Guard - Har Send API Me Check Hoga
- POST /api/notifications/send
- POST /api/notices
- POST /api/homework
- POST /api/attendance/mark
- POST /api/exam/marks
- Sab me: `if (role == Teacher && !isAssigned(teacherId, className)) return 403`

### Rule 5 - Frontend Guard - Dropdown Me Sirf Assigned Classes
- Teacher ke liye Class Dropdown me sirf Assigned Classes aayengi - GET /api/teachers/assign?teacherId= se
- All / Other Class ka Option Teacher ko dikhega hi nahi

---

## 5. PATCH - Kahan-Kahan Change Karna Hai (Developer Ke Liye)

### PATCH A - STORY-603 Homework (Epic 06)
- Old: Teacher koi bhi Class select kar sakta tha
- New: Teacher sirf Assigned Class select kar sakta hai, Backend me 403 check
- Eval Add: Teacher ne Other Class ko Homework diya -> Error "You can only assign homework to your assigned classes."

### PATCH B - STORY-602 Notice (Epic 06)
- Old: Notice sirf Admin ka tha
- New: Teacher bhi Assigned Class ko Notice bhej sakta hai, Admin All / Specific ko bhej sakta hai
- Eval Add: Teacher ne Other Class ko Notice bheja -> 403

### PATCH C - STORY-705 Notification (Epic 07) - MOST IMPORTANT
- Old: Koi Assigned Class check nahi tha, Bulk 50, Duplicate check hi tha
- New: Teacher ke liye Assigned Class check + 403, Admin ke liye All allowed
- Eval Add: 
  - Test: Teacher (Class 5-A assigned) ne Class 6-B ko Notification bheja -> 403, DB me Entry nahi
  - Test: Teacher ne Class 5-A ko Notification bheja -> Success, DB Entry bane

### PATCH D - STORY-704 Guard (Epic 07)
- Old: Role Guard tha, par Teacher View pages defined nahi the
- New: Teacher ke liye /teacher-dashboard + 7 Pages hi allowed, Baaki Redirect

### PATCH E - STORY-301 Attendance + STORY-502 Marks (Epic 03 / 05)
- Same Assigned Class check Attendance + Marks me bhi lagao
- Eval Add: Teacher ne Other Class ki Attendance li -> 403

### PATCH F - Skill Files
- skill-teacher/SKILL.md me Rule 11 add karo: Teacher sirf Assigned Class ko hi Notification / Homework / Notice / Attendance / Marks bhejega
- skill-auth-onboarding/SKILL.md me Rule 11 add karo: Teacher ke liye Class Scope check Backend me hoga
- skill-notification/SKILL.md me Rule 8 add karo: Teacher Scope Check

---

## 6. EVAL - New Tests Jo Ab Pass Hone Chahiye

### Test 1 - Teacher Assigned Class Ko Notification Bhej Sakta Hai
- Teacher: Ramesh, Assigned: Class 5-A
- Send Notification to Class 5-A -> Success, DB Entry bane

### Test 2 - Teacher Other Class Ko Notification Nahi Bhej Sakta
- Teacher: Ramesh, Assigned: Class 5-A
- Send Notification to Class 6-B -> Error 403 "You can only send notification to your assigned classes.", DB me Entry nahi banni chahiye

### Test 3 - Teacher Other Class Ka Student Nahi Dekh Sakta
- Teacher: Ramesh, Open /students?class=6-B -> 403 / Redirect /teacher-dashboard

### Test 4 - Teacher Fees Page Nahi Khol Sakta
- Teacher: Ramesh, Open /fees -> Redirect /teacher-dashboard + Toast "You do not have access to this page."

### Test 5 - Teacher Homework Sirf Assigned Class Ko De Sakta Hai
- Teacher: Ramesh, Homework Class 6-B ko diya -> 403

### Test 6 - Admin Kisi Bhi Class Ko Bhej Sakta Hai
- Admin: Principal, Send Notification to Class 6-B -> Success

### Test 7 - Teacher View Me Sirf 7 Pages Dikhne Chahiye
- Teacher Login -> Sidebar me sirf My Classes, Timetable, Attendance, Homework, Marks, Notices, Profile dikhe, Fees / Settings na dikhe

---

## 7. Definition of Done - Ye Fix Complete Tabhi Hoga Jab
- [ ] Teacher ne Other Class ko Notification bheja toh 403 aata hai, DB me Entry nahi banti
- [ ] Teacher ke Dropdown me sirf Assigned Classes dikhti hain
- [ ] Teacher View me sirf 7 Pages dikhte hain, Fees / Settings nahi dikhte
- [ ] Admin kisi bhi Class ko bhej sakta hai
- [ ] 7 New Eval Tests Pass hain
- [ ] Koi Hinglish UI text nahi hai, sab Standard English hai

