# AUDIT FIX PACK 2 - Role Demos + Counts + Fee Initial State + Mobile Scroll
## School CRM - Audit Round 2 - 11 Dec 2026
## Status: 710-713 Pack Done (P0+P1), Ye Pack Uske Baad Hai, 706-709 Se Pehle P0 Wala 714 Karna Hai

> Round 1 me humne Form + Parent Dashboard + Seed + Menu fix kiya tha.
> Round 2 me audit ne pakda hai ki Demo abhi bhi fake lag raha hai - Role badalne par bhi "Demo Admin" dikh raha hai, Counts match nahi ho rahe, Fees me Rs 0 dikh raha hai jab Student select hi nahi hua.
> Ye sab trust todte hain. Owner sochega "Ye demo hai ya real hai?"

---

## 1. FINDING -> TASK MAP

| Finding | Priority | Epic | Root Cause | Fix Task |
|---|---|---|---|---|
| Switching roles still shows "Demo Admin", Teacher preview no classes despite seeded assignments, Parent cannot inspect child | P0 | Epic 07 + Seed | Role switch sirf Menu badal raha hai, Login nahi badal raha. Session me abhi bhi Demo Admin hi hai. Teacher preview Demo Admin ke data se chal raha hai, Priya Sharma ke data se nahi. Parent preview Demo Parent ke linked child se nahi chal raha. | STORY-714 |
| Receptionist dashboard 2 pending follow-ups, Enquiry list 1 Follow-up record | P0 | Epic 01 | Dashboard aur List alag-alag logic use kar rahe hain. Dashboard: followUpDate <= today count kar raha hai. List: status == Follow-up filter kar rahi hai. New wali Enquiry (Pooja) Dashboard me aa rahi hai, List me nahi. Single source of truth nahi hai. | STORY-715 |
| Fee Collection: Student select karne se pehle Rs 0 Total/Paid/Due dikh raha hai, jabki 5 Students list me hain | P1 | Epic 02 | Component ka initial state total=0, paid=0, due=0 hai. Student select nahi hua toh bhi 0 dikh raha hai, jo real data lagta hai. Placeholder nahi hai. | STORY-716 |
| Mobile par 4 bade Receptionist KPI cards list ko neeche dhakel rahe hain, Principal ka nav lamba hai | P1 | Epic 06 + Epic 07 | KPI cards full-width stack ho rahe hain, Mobile par 4 cards = 2 screen. Follow-up ka kaam neeche chala jata hai. Principal ka nav flat list hai, group nahi hai. | STORY-717 |

---

## 2. STORY-714 - Role Demos Data-Linked - P0 - Sabse Pehle

### Bug - Kya Ho Raha Hai
- Role switch karo - Teacher, Parent, Accountant - Upar naam abhi bhi "Demo Admin" dikh raha hai
- Teacher preview me koi Assigned Class nahi dikh rahi, jabki Seed me Priya Sharma ko Class 5-A mili hui hai
- Parent preview me koi Bachcha inspect nahi ho raha, Child Switcher khaali hai
- Matlab: Role switch sirf UI ka natak hai, Data switch nahi ho raha

### Why Ye P0 Hai
- Owner demo me Teacher ban kar dekhega toh sochega "Teacher ka kaam hi nahi hai isme"
- Parent ban kar dekhega toh sochega "Mere bachche ka data kahan hai?"
- Demo ka purpose hi khatam ho jata hai

### Fix - 2 Options, 1 Chuno - Recommended: Option A

#### Option A - Distinct Role Logins (Recommended - Real Jaisa)
- Demo Login Page par 6 alag Login Buttons dikhao, Har Button ek real User se login karega:
  - Receptionist: Ritu Verma (receptionist@demo.com / 9876543211) - Enquiries + Follow-ups dikhenge
  - Teacher: Priya Sharma (priya@demo.com / 9876543212) - Class 5-A, Aarav + Ananya + Vikash dikhenge
  - Parent: Anil Singh (anil@demo.com / 9876543210) - Sirf Aarav dikhega, Child inspect ho
  - Accountant: Suresh Gupta (accountant@demo.com / 9876543213) - Fees + Receipts dikhenge
  - Principal: Meena Iyer (principal@demo.com / 9876543214) - School View dikhega
  - Owner: Rajesh Singh (owner@demo.com / 9876543215) - Sab kuch dikhega
- Har Login par Backend se real User + real Role + real Assigned Classes + real Linked Children aayenge
- Upar naam "Demo Admin" nahi, us User ka naam dikhega: "Priya Sharma - Teacher, Class 5-A"
- Logout karke dusra Role login karo toh purana Session clear hoga, naya User ka data aayega

#### Option B - Preview That Loads Right User (Agar Option A Nahi Karna Hai)
- Role Switcher dropdown me Role chuno toh Frontend POST /api/demo/switch-role { role } karega
- Backend us Role ka Demo User return karega + uska Token dega
- Frontend Session ko naye User se replace karega, Page reload hoga, Upar naam badlega
- Ye bhi chalega, lekin Option A zyada real lagta hai, Owner ko samajh aayega ki alag-alag login hote hain

### Fix - Kya Karna Hai
1. File: `server/seed/demoSeed.js` - 6 Demo Users banao, Upar wale Mobile + Email + Role + Assigned Classes + Linked Children ke saath (STORY-712 ke Seed me add karo, alag seed mat banao)
2. File: `client/src/pages/Login.jsx` - Demo Login Buttons add karo, Har Button POST /api/auth/demo-login { role } karega
3. File: `server/features/auth/` - POST /api/auth/demo-login - Demo User ka Token dega, Password mat mango, Demo ke liye hi hai, Prod me disable karo
4. File: `client/src/components/Header.jsx` - Upar naam Session User se aana chahiye, Hardcoded "Demo Admin" mat likho
5. File: `client/src/pages/TeacherDashboard.jsx` - Teacher ke Assigned Classes `teacher.assignedClasses` se aani chahiye, Seed se aani chahiye, Hardcoded khaali mat rakho
6. File: `client/src/pages/ParentDashboard.jsx` - Parent ke Children `parent.children` se aane chahiye, Child inspect karne par us Bachche ka Attendance / Fees / Homework khule
7. Guardrail: Demo Login ko Prod me disable karo - ENV `ENABLE_DEMO_LOGIN=false` par Demo Buttons mat dikhao

### Acceptance
- Teacher login (Priya) -> Upar "Priya Sharma - Teacher" dikhe, Class 5-A dikhe, Aarav / Ananya / Vikash dikhe
- Parent login (Anil) -> Upar "Anil Singh - Parent" dikhe, Aarav dikhe, Aarav par click karo toh uska Attendance / Fees / Homework khule
- Receptionist login (Ritu) -> Upar "Ritu Verma - Receptionist" dikhe, Enquiries + Follow-ups dikhe
- Role badalne par "Demo Admin" kabhi nahi dikhna chahiye
- Teacher preview me "No assigned classes" nahi dikhna chahiye

---

## 3. STORY-715 - Reconcile Follow-up Counts - P0

### Bug - Kya Ho Raha Hai
- Receptionist Dashboard: 2 Pending Follow-ups
- Enquiry List: 1 Follow-up Record
- Dono alag number dikha rahe hain, Owner sochega "Kaunsa sahi hai?"

### Root Cause - Logic Alag Hai
- Dashboard logic (probable): `followUpDate <= today AND status != Admitted AND status != Cancelled` -> Pooja (New, Follow-up 12 Dec) + Aman (Follow-up, Follow-up 13 Dec) = 2
- List logic (probable): `status == Follow-up` -> Sirf Aman = 1, Pooja New hai isliye List me nahi aayi
- Matlab: Dashboard "Pending" ko Follow-up Date se ginta hai, List "Follow-up" ko Status se ginti hai. Dono ki definition alag hai.

### Fix - Single Source Of Truth - Ek Definition Sab Jagah

**Definition - Pending Follow-up:**
```
Pending Follow-up = status IN [New, Follow-up] AND followUpDate <= today AND status NOT IN [Admitted, Cancelled, No Response]
```
- New + Follow-up dono Pending hain, kyunki dono ka Follow-up karna hai
- Admitted / Cancelled Pending nahi hain, unka kaam khatam ho gaya
- Overdue = followUpDate < today
- Today = followUpDate == today
- Upcoming = followUpDate > today

**Fix - Kya Karna Hai**
1. File: `server/utils/enquiryCounts.js` (NEW) - Ek hi function banao: `getPendingFollowups(enquiries)` - Dashboard aur List dono isi ko use karenge, Alag-alag logic mat likho
2. File: `server/features/enquiries/` - API `GET /api/enquiries?filter=pending` -> Upar wali definition se filter karo
3. File: `client/src/pages/ReceptionistDashboard.jsx` - Dashboard me Pending Follow-ups ka number isi API se aana chahiye, Apna alag count mat karo
4. File: `client/src/pages/EnquiryList.jsx` - List me Filter Buttons: All | Pending (2) | Today | Overdue | Admitted - Har Button ka count Dashboard se match hona chahiye
5. UI: Dashboard me Pending Follow-ups par click karo toh EnquiryList khule, Pending filter ke saath - Dono ka number same dikhe

### Acceptance
- Dashboard Pending = 2, List Pending Filter = 2 - Dono same
- Pooja (New, Follow-up 12 Dec) + Aman (Follow-up, Follow-up 13 Dec) dono Pending me aayen
- Neha (Admitted) Pending me nahi aaye
- Dashboard se click karke List kholo toh same 2 Enquiries dikhen

---

## 4. STORY-716 - Fee Collection Initial State - P1

### Bug - Kya Ho Raha Hai
- Fee Collection Page kholo, Student select nahi kiya, phir bhi upar Rs 0 Total / Paid / Due dikh raha hai
- Neeche 5 Students ki list bhi dikh rahi hai
- Owner sochega "Ye Rs 0 kiska hai? Kya sabka Fees 0 hai? Ya kisi ka nahi hai?"

### Root Cause
- Component ka initial state: `total=0, paid=0, due=0` hai
- Student select nahi hua toh bhi 0 dikh raha hai, jo real data lagta hai
- Placeholder nahi hai, Instruction nahi hai

### Fix - Kya Karna Hai
1. File: `client/src/pages/FeeCollection.jsx`
   - Initial state: `selectedStudent = null, fees = null` - 0 mat rakho, null rakho
   - Jab `selectedStudent == null` hai toh Totals ki jagah Placeholder dikhao:
     - Box me likho: "Select a student to view fees"
     - Totals ki jagah `--` dikhao, Rs 0 mat dikhao
     - Button: "Select Student" - Disabled nahi, List se select karne ko bolo
   - Jab Student select ho jaye toh hi Totals dikhao: Total / Paid / Due + Payment History
   - List me 5 Students dikhenge, Har Student par click karo toh uska Fees khule
2. Guardrail: Kabhi bhi Rs 0 ko Default mat dikhao jab Data load hi nahi hua hai. Loading hai toh "Loading..." dikhao, No Data hai toh "No fees record found" dikhao, Rs 0 sirf tab dikhao jab sach me Fees 0 hai (e.g., Ananya ka Due 0 hai, wo real hai)

### Acceptance
- Page kholo, Student select nahi kiya -> "Select a student to view fees" dikhe, Totals me `--` dikhe, Rs 0 nahi dikhe
- Aarav select karo -> Total 12000, Paid 8000, Due 4000 dikhe, History me 1 Payment dikhe
- Ananya select karo -> Total 12000, Paid 12000, Due 0 dikhe - Ye Rs 0 real hai, isliye dikhega

---

## 5. STORY-717 - Reduce Mobile Scrolling - P1

### Bug - Kya Ho Raha Hai
- Mobile par Receptionist Dashboard me 4 bade KPI Cards full-width stack ho rahe hain, 2 screen le lete hain, Enquiry List neeche chali jati hai
- Follow-up ka kaam sabse important hai, lekin wo neeche hai, pehle KPI dekhne padte hain
- Principal ka nav lamba hai, flat list hai, dhoondhna mushkil hai

### Fix - Kya Karna Hai

#### Receptionist Dashboard - Mobile
1. File: `client/src/pages/ReceptionistDashboard.jsx`
   - KPI Cards ko Compact karo: Full-width mat rakho, 2-col grid rakho, Har Card me sirf Number + Label rakho, Bada icon / Bada text mat rakho
   - Order badlo: Pehle "Today's Follow-ups" List dikhao, Uske baad KPI Cards dikhao, Ya KPI ko 1 compact row me dikhao
   - Example Mobile Layout:
     ```
     [ Today's Follow-ups (2) - List ]
     [ Pending: 2 | Today: 1 | Overdue: 1 | Admitted: 1 ] - Compact Row, 2-col grid
     [ Enquiry List ]
     ```
   - Desktop par 4 Cards theek hain, Mobile par Compact hone chahiye - CSS me `@media (max-width: 768px)` me Card ko chhota karo

#### Principal Navigation - Simplify Karo
2. File: `client/src/components/Sidebar.jsx` - Principal ke liye Nav ko Group karo, Flat list mat rakho
   - Group 1: Overview - Dashboard
   - Group 2: Admissions - Enquiries, Follow-ups, Admissions
   - Group 3: Academics - Classes, Attendance, Homework, Exams
   - Group 4: Finance - Fees, Receipts, Reports
   - Group 5: People - Teachers, Students, Parents
   - Group 6: Settings - School Profile, Users
   - Har Group collapsible ho, Default me sirf Overview + Admissions khula ho, Baaki band ho
   - Mobile Bottom Nav: Home, Enquiries, Fees, Profile - 4 hi items, Baaki Sidebar me

### Acceptance
- Mobile (375px) me Receptionist Dashboard kholo -> Pehle Today's Follow-ups dikhe, KPI Cards 2-col compact dikhen, Enquiry List 1 screen ke andar dikhe, 2 screen se zyada scroll nahi ho
- Principal login karo -> Nav Grouped dikhe, Flat lambi list nahi dikhe, Group collapse / expand ho
- Desktop par bhi kaam kharab nahi hona chahiye, Desktop ka layout same rahe

---

## 6. ORDER

```
714 Role Demos Data-Linked (P0) -> 715 Follow-up Counts (P0) -> 716 Fee Initial State (P1) -> 717 Mobile Scroll (P1)
  |
  v
712 Seed ke saath hi karna hai - 714 ko 712 ka Seed chahiye (6 Demo Users)
  |
  v
Phir: 706 Owner/Principal -> 707 Accountant/Receptionist -> 708 Multi-Role -> 709 Firebase
```

## 7. EVAL - Har Story Ke Liye

- 714: Har Role login karo -> Upar sahi naam dikhe, Teacher ko Class 5-A dikhe, Parent ko Aarav inspect ho, "Demo Admin" kabhi nahi dikhe
- 715: Dashboard Pending = List Pending = 2, Dono same, Click karke List kholo toh same 2 dikhen
- 716: Student select nahi kiya -> "Select a student" + `--` dikhe, Rs 0 nahi dikhe, Aarav select karo toh 12000/8000/4000 dikhe
- 717: Mobile 375px me Receptionist Dashboard -> Follow-ups pehle dikhen, KPI 2-col compact, 2 screen se zyada scroll nahi, Principal Nav Grouped dikhe
