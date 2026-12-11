# ROLE MATRIX V2 - 7 ROLES - Complete Product
## School CRM - Epic 07 Add-on - 701-705 DONE, Ye Uske Baad Ka Kaam Hai
## Date: 11 Dec 2026

> 701-705 DONE hai - Isko dobara mat kholo.
> Ye V2 uske upar Add-on hai. Naye Tasks: 706, 707, 708.
> Purana 4-Role system: Super Admin, School Admin/Principal (merged), Teacher, Parent - Ab 7-Role system me upgrade hoga.

---

## 1. KYU V2 CHAHIYE - Problem

### Purana System - 4 Roles - Kya Galat Tha
- School Admin / Principal ek hi Role me mile hue the
- Owner ka koi Role nahi tha - Demo me Malik bolega "Mera Page kahan hai?"
- Accountant ka koi Role nahi tha - Fees ka kaam Principal ko karna pad raha tha, real me nahi hota
- Receptionist ka koi Role nahi tha - Enquiry / Admission ka kaam Admin kar raha tha
- Teacher ka View kal fix ho gaya tha, baaki Staff ka View defined nahi tha

### Naya System - 7 Roles - Final Lock MVP Ke Liye
```
1. Super Admin (Infynetic)
2. School Owner / Director / Manager
3. Principal
4. Teacher (Class Teacher + Subject Teacher)
5. Accountant / Fee Clerk
6. Receptionist / Admission Counsellor
7. Parent
```
- Phase 2 me: Vice Principal / Coordinator, Librarian, Transport Incharge, Student (9-12) - Abhi nahi

---

## 2. ROLE MATRIX - Har Role Kya Kar Sakta Hai, Kya Nahi

| Feature | Super Admin | Owner | Principal | Teacher | Accountant | Receptionist | Parent |
|---|---|---|---|---|---|---|---|
| **Landing + Create School** | YES - Create | NO | NO | NO | NO | NO | NO |
| **Onboarding** | Link bhejega | YES - Apne School ka | YES - Help karega | NO | NO | NO | NO |
| **Dashboard - Full School Stats** | All Schools | YES - Finance + Full | YES - Academic + Full | NO - Teacher View | NO - Fees View | NO - Enquiry View | NO - Parent View |
| **Student - Add / Edit** | NO | VIEW ONLY | VIEW ALL | VIEW - Assigned Only | VIEW ONLY | YES - Add / Edit Enquiry se | VIEW - Apna Baccha |
| **Student - Other Class View** | NO | YES | YES | NO - 403 | VIEW ONLY - Fees ke liye | VIEW - Admission ke liye | NO |
| **Attendance - Mark** | NO | NO | VIEW ALL | YES - Assigned Only | NO | NO | VIEW - Apna Baccha |
| **Attendance - Correction** | NO | NO | YES - Approve | Request Only | NO | NO | NO |
| **Fees - View** | NO | YES - Full | VIEW ONLY - Summary | NO - Page hi nahi khulega | YES - Full | VIEW ONLY - Due batane ke liye | VIEW - Apna Baccha |
| **Fees - Collect / Receipt** | NO | NO | NO | NO | YES - Only Accountant | NO | NO |
| **Fees - Structure / Discount / Refund** | NO | YES - Approve | NO - Recommend | NO | YES - Entry, Owner Approve | NO | NO |
| **Fees - Reminder** | NO | NO | NO | NO | YES | NO | NO - Receive Only |
| **Exam - Setup / Publish** | NO | NO | YES - Approve | NO | NO | NO | NO |
| **Marks Entry** | NO | NO | VIEW ALL | YES - Own Subject + Assigned | NO | NO | VIEW - Result Only |
| **Homework - Assign / Check** | NO | NO | VIEW ALL | YES - Assigned Only | NO | NO | VIEW - Apna Baccha |
| **Notice - Create** | NO | YES - All | YES - All / Specific | YES - Assigned Only | NO | YES - Admission / Event Notice, Principal Approve | NO - Receive Only |
| **Notification - Send** | NO | YES - All | YES - All / Specific | YES - Assigned Only | YES - Fees Reminder Only | YES - Admission / Enquiry Only | NO - Receive Only |
| **Enquiry - Add / Follow-up** | NO | VIEW | VIEW | NO | NO | YES - Full | NO |
| **Admission - Confirm** | NO | YES - Approve | YES - Approve | NO | NO | YES - Entry | NO |
| **Teacher - Add / Assign / Leave Approve** | NO | YES - Approve | YES - Assign + Leave Approve | VIEW - Apna | NO | NO | NO |
| **Leave - Apply / Approve** | NO | VIEW | YES - Approve Teacher Leave | YES - Apply | YES - Apply | YES - Apply | NO |
| **Settings - School Profile** | NO | YES | NO - Suggest | NO | NO | NO | NO |
| **User - Add / Role Assign** | NO | YES - Principal / Accountant / Receptionist bana sakta hai | YES - Teacher bana sakta hai | NO | NO | NO | NO |

### Hard Rules - Backend Guard Har API Me
- Frontend me Page chhupane se kaam nahi chalega, Backend me bhi check hoga
- Galat Role ne API call ki toh 403 + Toast "You do not have access to this page."
- Error Message Standard English me, Hinglish nahi

---

## 3. HAR ROLE KA VIEW - Login Ke Baad Kya Dikhega

### 3.1 Super Admin View - /admin (701 me bana, V2 me change nahi)
- Leads, Schools, Onboarding Links, Plans
- School ka andar ka data nahi dekhega

### 3.2 Owner View - /owner-dashboard (NEW - 706)
- Cards: Total Fees Collected Today, Pending Fees, Total Students, Total Teachers, Present Today
- Table: Daily Collection (Accountant ne kitna collect kiya), Pending Fees Top 10, Teacher Salary Summary
- Buttons: View Full Fees Report, View Teacher Report, Approve Discount / Refund
- Nahi dikhega: Attendance Mark, Homework, Marks Entry, Enquiry Follow-up

### 3.3 Principal View - /principal-dashboard (NEW - 706, Pehle School Admin ke saath mila hua tha)
- Cards: Present Today, Absent Today, Teachers Present, Pending Leaves, Upcoming Exams, Pending Homework to Check
- Table: Teacher Leave Requests, Absent Students, Exam Results Summary
- Buttons: Approve Leave, Approve Notice, Approve Exam, View All Classes
- Nahi dikhega: Fees Collect Button, Fees Structure Edit, Receipt Print

### 3.4 Teacher View - /teacher-dashboard (Kal fix ho gaya, V2 me same rahega)
- 7 Pages hi: Dashboard, My Classes, Timetable, Attendance, Homework, Marks, Notices, Profile + Leave
- Fees / Settings nahi dikhega

### 3.5 Accountant View - /accountant-dashboard (NEW - 707)
- Cards: Collected Today, Pending Today, Due This Month, Receipts Today
- Table: Due List (Class-wise), Recent Payments, Pending Reminders
- Buttons: Collect Fees, Print Receipt, Send Reminder, Add Discount (Owner Approve ke baad)
- Pages: Fees Collect, Due List, Receipts, Reminder History, Student Fees (View Only - Fees ke liye)
- Nahi dikhega: Marks Entry, Attendance Mark, Homework, Notice Create, Teacher Assign

### 3.6 Receptionist View - /receptionist-dashboard (NEW - 707)
- Cards: New Enquiries Today, Follow-up Pending, Admissions Today, Calls Pending
- Table: Enquiry List (New / Follow-up / Admitted / Rejected), Today's Follow-ups
- Buttons: Add Enquiry, Follow-up Call, Convert to Admission, Send Admission Link
- Pages: Enquiry List, Admission Form, Visitor Entry, Notice (Admission / Event)
- Nahi dikhega: Fees Collect, Marks Entry, Teacher Assign, Settings

### 3.7 Parent View - /parent-dashboard (701-705 me basic tha, V2 me same)
- Cards: Apne Bacche ki Attendance %, Fees Due, Homework Pending, Result
- Pages: My Child Attendance, Fees, Homework, Notices, Result - Sirf apne Bacche ka
- Nahi dikhega: Doosre Bacche ka data, Fees Collect, Marks Entry

---

## 4. MULTI-ROLE - 1 Aadmi, 2 Roles (NEW - 708)

### Problem - Chhote School Me 1 Aadmi 2 Kaam Karta Hai
- Example: Principal hi Accountant bhi hai, Teacher hi Receptionist bhi hai
- 2 Login mat do, 1 Login me hi 2 Roles ka access de do

### Rule
- User ka Primary Role 1 hi hoga - Jaise Principal
- Extra Role alag se assign hoga - Jaise Extra Role: Accountant
- Login 1 hi rahega, Sidebar me dono Roles ke Pages dikhenge
- Example: Principal + Accountant -> Sidebar me Principal Dashboard + Fees Collect dono dikhenge
- Extra Role hatane par wapas sirf Primary Role dikhega, Data delete nahi hoga
- Extra Role sirf Owner / Principal de sakta hai, Teacher khud nahi le sakta

### Data Model - User Me Add Karo (701-705 me User bana tha, usme field add karo)
```
User:
  role: String - Primary Role (Principal / Teacher / Accountant / etc)
  extraRoles: [String] - ["Accountant", "Receptionist"] - Default []
  schoolId, name, mobile, email, googleId, isActive
```
- Do NOT create new User model, existing User me extraRoles field add karo

---

## 5. PATCH - 701-705 DONE Hai, Ab Kya Change Hoga

### 706 - Owner + Principal Split (School Admin ko alag karo)
- Old: School Admin / Principal ek hi Role tha, /dashboard sab dekh sakta tha
- New: School Admin Role khatam, Owner + Principal alag-alag Roles banenge
- Old School Admin Users ko Owner ya Principal me migrate karo - Manual, 1 baar ka kaam, Data delete nahi hoga
- New Pages: /owner-dashboard, /principal-dashboard
- Eval: Old School Admin login kare toh usko Owner ya Principal me se ek chunna padega, dono ka access ek saath nahi milega bina Extra Role ke

### 707 - Accountant + Receptionist (Naye Roles)
- Old: Fees ka kaam Principal karta tha, Enquiry ka kaam Admin karta tha
- New: Accountant sirf Fees, Receptionist sirf Enquiry / Admission
- New Pages: /accountant-dashboard, /receptionist-dashboard
- Eval: Accountant ne Marks Entry ki koshish ki -> 403, Receptionist ne Fees Collect ki koshish ki -> 403

### 708 - Multi-Role + Permission (1 Aadmi, 2 Roles)
- Old: 1 User = 1 Role, 2 kaam ke liye 2 Login chahiye tha
- New: User.extraRoles se 2 Roles ka access 1 Login me
- Eval: Principal + Accountant wale User ko Fees Collect bhi dikhega + Principal Dashboard bhi dikhega, Teacher + Receptionist wale ko Enquiry bhi dikhega + Homework bhi dikhega

### Skill Files Me Add Karo
- skill-auth-onboarding/SKILL.md me Rule 12 add karo: 7 Roles final hain, School Admin Role ab nahi hai
- skill-teacher/SKILL.md me Rule 12 add karo: Teacher ke liye Assigned Class check pehle se hai, V2 me same rahega
- skill-fees/SKILL.md me Rule 8 add karo: Fees Collect sirf Accountant karega, Teacher / Receptionist nahi

---

## 6. EVAL - New Tests Jo Pass Hone Chahiye (706-708)

### 706 Tests
- Owner ne Fees Report dekha -> Success
- Owner ne Attendance Mark ki koshish ki -> 403
- Principal ne Leave Approve kiya -> Success
- Principal ne Fees Collect ki koshish ki -> 403
- Principal ne Fees Structure Edit ki koshish ki -> 403

### 707 Tests
- Accountant ne Fees Collect kiya -> Success, Receipt bane
- Accountant ne Marks Entry ki koshish ki -> 403
- Receptionist ne Enquiry Add kiya -> Success
- Receptionist ne Fees Collect ki koshish ki -> 403
- Receptionist ne Teacher Assign ki koshish ki -> 403

### 708 Tests
- Principal + Accountant wale User ko Fees Collect + Principal Dashboard dono dikhe
- Extra Role hatane par Fees Collect gayab ho jaye, Principal Dashboard rahe
- Teacher khud apna Extra Role nahi le sakta -> 403, Sirf Owner / Principal de sakta hai

---

## 7. Definition of Done - V2 Complete Tabhi Hoga Jab
- [ ] 706, 707, 708 sab develop me Merge ho gaye, 701-705 dobara nahi khole
- [ ] Har Story ka Eval Pass hai
- [ ] School Admin Role khatam ho gaya, Owner + Principal alag hain
- [ ] Accountant sirf Fees, Receptionist sirf Enquiry karta hai
- [ ] 1 User ko 2 Roles ka access 1 Login me milta hai
- [ ] Galat Role ne API call ki toh 403 aata hai
- [ ] Koi Hinglish UI text nahi hai, sab Standard English hai
- [ ] Teacher ka Assigned Class Rule pehle jaisa hi hai, toota nahi hai
