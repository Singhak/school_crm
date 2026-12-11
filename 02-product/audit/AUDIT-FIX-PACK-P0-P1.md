# AUDIT FIX PACK - P0 + P1 - Admissions + Parent + Seed + Role Menu
## School CRM - Audit Date: 11 Dec 2026
## Status: 701-705 DONE, 706-708 Pending, 709 Firebase Pending, Ye Fix Pack 709 Ke Baad Nahi, P0 Pehle Karna Hai

> Audit sahi hai. Ye demo bugs nahi hain, ye product promise todte hain.
> P0 = Release Block. P1 = Demo Block. P0 ke bina demo dikhane ka matlab nahi hai.

---

## 1. FINDING -> TASK MAP

| Finding | Priority | Epic | Root Cause (Probable) | Fix Task |
|---|---|---|---|---|
| Add Enquiry leads to list, no create form, New Enquiry button reloads list | P0 | Epic 01 Admission | EnquiryList.jsx me New Enquiry button ka onClick / navigate galat hai - /enquiries par bhej raha hai, /enquiries/new par nahi. List me Create button hi nahi hai. | STORY-710 |
| Parent login shows school-wide totals, recent admissions, fee payments, broad menu | P0 | Epic 07 + Epic 06 | Parent Dashboard school-wide API use kar raha hai - /api/dashboard/school ya /api/fees/all - Parent ke liye /api/parent/child-* API use hona chahiye tha. Menu role se filter nahi ho raha. | STORY-711 |
| Accountant shows Rs 2000 collected, receipt for generic Student no class, Aarav Rs 0, Parent charts Rs 0, Enquiries already admitted no follow-ups, Teacher no classes | P1 | Epic 02 + Epic 06 + Seed | Seed data incoherent hai - alag-alag task me alag dummy data bana, ek kahani nahi banayi. Aarav ka Fee record hi nahi bana. | STORY-712 |
| Role UX noisy, broad menu across roles, dashboards long scroll, Teacher no classes to explore | P1 | Epic 04 + Epic 07 | Menu + Dashboard role se filter nahi ho raha, Teacher assigned classes seed me nahi hai. | STORY-713 |

---

## 2. P0-1 - STORY-710 - Admissions Capture Fix - Sabse Pehle

### Bug - Kya Ho Raha Hai
- Receptionist -> Add Enquiry dabao -> Enquiry List khul jati hai, Form nahi khulta
- List bhari hui hai toh Create button dikhta hi nahi
- List khaali hai toh New Enquiry button hai, lekin wo bhi List ko reload karta hai
- Matlab: Enquiry capture ka rasta hi band hai, "Capture every enquiry" promise toot gaya

### Fix - Kya Karna Hai
1. File: `client/src/pages/EnquiryList.jsx` - Poora check karo
   - Empty-state New Enquiry button ka onClick `navigate('/enquiries/new')` hona chahiye, `navigate('/enquiries')` nahi
   - Populated list me upar Right me `+ New Enquiry` Button add karo, hamesha dikhega, chahe list bhari ho ya khaali
   - Header me bhi `Add Enquiry` ka link `/enquiries/new` par jana chahiye, `/enquiries` par nahi
2. File: `client/src/pages/EnquiryForm.jsx` - Check karo ki route exist karta hai
   - Route: `App.jsx` me `/enquiries/new` -> EnquiryForm, `/enquiries/:id/edit` -> EnquiryForm
   - Form save hone ke baad `/enquiries` par wapas jaye + Toast "Enquiry saved"
3. Guardrail: Receptionist ko Enquiry Create ka permission hona chahiye, 706-707 ke Role Matrix se check karo, Permission missing ho toh Button disable mat karo, Permission do
4. Eval: Receptionist login -> Add Enquiry -> Form khule -> Save karo -> List me nayi Enquiry dikhe, Follow-up date ke saath

### Acceptance
- Add Enquiry -> Form khulta hai, List nahi
- List bhari ho toh bhi + New Enquiry dikhta hai
- Empty-state button List reload nahi karta, Form kholta hai
- Save ke baad List me Enquiry dikhti hai

---

## 3. P0-2 - STORY-711 - Parent Dashboard Role Fix - Dusra P0

### Bug - Kya Ho Raha Hai
- Parent login par School-wide totals, Recent Admissions, Fee Payments dikh rahe hain
- Role Matrix ke hisab se Parent ko sirf apne Bachche ka data dikhna chahiye: Attendance, Fees, Homework, Notices, Results
- Ye UI mismatch hai, Backend data access test nahi hua hai - Isliye Backend bhi check karna hai

### Fix - Kya Karna Hai
1. Frontend - Parent Dashboard alag karo
   - File: `client/src/pages/ParentDashboard.jsx` - School-wide components hatao: School Totals, Recent Admissions, All Fee Payments
   - Sirf ye dikhao: Mere Bachche (1 ya 2 bachche), Har Bachche ka Attendance %, Fees Due / Paid, Homework (aaj ka), Notices (school + class), Results (last exam)
   - Agar 2 bachche hain toh upar Child Switcher dropdown dikhao: Aarav / Ananya
2. Backend - Parent API filter karo
   - API: `GET /api/parent/children` -> Sirf us Parent ke linked Students return karo, School ke saare Students mat bhejo
   - API: `GET /api/parent/child/:studentId/attendance`, `/fees`, `/homework`, `/results`, `/notices`
   - Har API me check karo: `student.parentId === req.user.id` ya `studentId` Parent ke children me hai, nahi hai toh 403
   - Purane School-wide API `/api/dashboard/school`, `/api/fees/all` ko Parent role se block karo - Backend me Role check lagao, sirf Frontend chhupana kaafi nahi hai
3. Menu - Parent ke liye sirf ye menu dikhao: Dashboard, My Children, Attendance, Fees, Homework, Notices, Results, Profile. Baaki menu: Admission, Fees Collection, Attendance Mark, Teacher, Reports - Mat dikhao
4. Eval: Parent login -> School Totals nahi dikhne chahiye, Sirf apne Bachche ka data dikhe, Dusre Parent ke Bachche ka data URL badal kar bhi na khule (403 aaye)

### Acceptance
- Parent ko School-wide Totals, Recent Admissions, All Payments nahi dikhte
- Parent ko sirf apne Bachche ka Attendance, Fees, Homework, Notices, Results dikhte hain
- Backend me Parent dusre Bachche ka data nahi dekh sakta (403)
- Menu me sirf Parent wale items dikhte hain

---

## 4. P1-1 - STORY-712 - Demo Seed Fix - Kahani Ek Banao

### Bug - Kya Ho Raha Hai
- Accountant: Rs 2000 collected, Receipt par generic "Student" likha hai, Class nahi hai
- Aarav ke Fees: Rs 0 Total / Paid / Due, Payment History khaali hai
- Parent Charts: Pehle ke din Rs 0 dikh rahe hain
- Dono Enquiries already Admitted hain, Follow-up nahi hai
- Teacher ke paas koi Assigned Class nahi hai
- Matlab: Demo me koi kahani nahi hai, Evaluator ko workflow samajh nahi aayega

### Fix - Seed Data Ko Ek Kahani Banao - School: Demo Public School, Session 2026-27

**School:** Demo Public School, 450 Students, Hindi + English Medium
**Classes:** Class 5-A (Teacher: Priya Sharma), Class 6-B (Teacher: Rohit Verma)

**Students - Sirf 5 Demo Students Rakho, Zyada Nahi:**
1. Aarav Singh - Class 5-A, Parent: Anil Singh (9876543210) - Fees: Total 12000, Paid 8000, Due 4000, Last Payment 5000 on 05 Dec 2026 via UPI, Receipt No: R-101
2. Ananya Sharma - Class 5-A, Parent: Sunita Sharma - Fees: Total 12000, Paid 12000, Due 0, Payment 12000 on 01 Dec 2026 via Cash
3. Rohan Gupta - Class 6-B, Parent: Ramesh Gupta - Fees: Total 15000, Paid 5000, Due 10000, Payment 5000 on 03 Dec 2026 via Card
4. Sneha Verma - Class 6-B - Fees: Total 15000, Paid 0, Due 15000, No Payment Yet
5. Vikash Yadav - Class 5-A - Fees: Total 12000, Paid 6000, Due 6000

**Enquiries - 3 Enquiries, Alag-Alag Stage Me:**
1. Pooja Singh - Class 6 - Status: New - Follow-up: 12 Dec 2026 - Source: Walk-in - Abhi Admitted nahi hui
2. Aman Kumar - Class 5 - Status: Follow-up - Follow-up: 13 Dec 2026 - Source: Phone - 2 baar baat hui
3. Neha Patel - Class 5 - Status: Admitted - Admitted on 10 Dec 2026 - Ab Student ban gayi hai

**Attendance - Last 5 Days Ka Data:**
- Aarav: 4/5 Present, 1 Absent (09 Dec)
- Ananya: 5/5 Present
- Rohan: 3/5 Present

**Homework - Aaj Ka:**
- Class 5-A: Maths Ch-4, Hindi Ch-2
- Class 6-B: Science Ch-5

**Teacher Assigned Classes:**
- Priya Sharma -> Class 5-A (Maths + Hindi), 2 Students nahi, Poori Class
- Rohit Verma -> Class 6-B (Science + English)

### Fix - Kya Karna Hai
1. File: `server/seed/demoSeed.js` - Purana seed delete karke naya seed banao, Upar wali kahani ke hisab se
2. Receipt me Student Name + Class + Parent Name + Payment Mode + Receipt No - Generic "Student" mat likho
3. Fees me Aarav ka Total 12000, Paid 8000, Due 4000 hona chahiye, Rs 0 nahi
4. Parent Charts me Last 7 Days ka Fees Collection dikhega: 01 Dec 12000, 03 Dec 5000, 05 Dec 5000 - Rs 0 nahi
5. Seed ko `npm run seed:demo` se chalao, Har baar same data aana chahiye, Duplicate nahi banana chahiye

### Acceptance
- Accountant Dashboard: Collected Rs 26000 (12000+5000+5000+...), Receipt me Name + Class dikhe
- Aarav Fees: Total 12000, Paid 8000, Due 4000, History me 1 Payment dikhe
- Enquiries: 1 New, 1 Follow-up, 1 Admitted - Sab Admitted nahi hone chahiye
- Teacher Priya ko Class 5-A dikhe, Khali na dikhe

---

## 5. P1-2 - STORY-713 - Role Menu + Dashboard Cleanup

### Bug - Kya Ho Raha Hai
- Menu sab Roles ko broad dikh raha hai, Teacher ko bhi Admission / Fees Collection dikh raha hai
- Dashboards me bahut scrolling hai, Mobile par cards stack ho jate hain lekin lambi list hai
- Teacher demo me koi Assigned Class nahi hai, isliye explore karne ko kuch nahi hai

### Fix - Kya Karna Hai
1. Menu - Role se filter karo - File: `client/src/components/Sidebar.jsx`
   - Super Admin / Owner: Sab kuch
   - Principal: Sab kuch, lekin Fees Collection nahi, Fees View only
   - Teacher: Dashboard, My Classes, Attendance, Homework, Marks, Notices - Admission, Fees Collection, Reports mat dikhao
   - Accountant: Dashboard, Fees, Receipts, Reports - Admission, Attendance Mark, Homework mat dikhao
   - Receptionist: Dashboard, Enquiries, Follow-ups, Visitors - Fees Collection, Marks mat dikhao
   - Parent: Dashboard, My Children, Attendance, Fees (View), Homework, Notices, Results
2. Dashboard - Top 4 Cards hi rakho, Baaki neeche
   - Teacher Dashboard: My Classes (2), Today's Attendance Pending, Homework Pending, Notices - Bas
   - Accountant Dashboard: Today's Collection, This Month Collection, Pending Dues, Receipts - Bas
   - Mobile: Cards 2-col grid, Scroll kam karo, Fixed Bottom Nav sirf 4 items: Home, Enquiry / Fees / Classes (Role ke hisab se), Notifications, Profile
3. Teacher Assigned Classes - STORY-712 ke Seed se aayega, Uske bina 713 pass nahi hoga

### Acceptance
- Har Role ko sirf apna Menu dikhe, Dusre Role ka Menu na dikhe
- Mobile par Dashboard 2 screen se zyada lamba na ho, 4 Cards + 1 List
- Teacher ko Class 5-A dikhe, Khali na dikhe

---

## 6. ORDER - Kaise Karna Hai

```
P0 Pehle:
  STORY-710 Admissions Capture Fix -> PR -> Merge
  STORY-711 Parent Dashboard Role Fix -> PR -> Merge

P1 Uske Baad:
  STORY-712 Demo Seed Fix -> PR -> Merge
  STORY-713 Role Menu Cleanup -> PR -> Merge (712 ke baad, kyunki Teacher Classes Seed se aayenge)

Phir:
  706 Owner/Principal -> 707 Accountant/Receptionist -> 708 Multi-Role -> 709 Firebase
```

## 7. EVAL - Har Story Ke Liye

- 710: Receptionist Add Enquiry -> Form khule -> Save -> List me dikhe
- 711: Parent login -> School Totals nahi dikhe, Dusre Bachche ka data 403 aaye
- 712: Seed chalao -> Aarav Fees 12000/8000/4000, Receipt me Name+Class, Enquiries 1 New + 1 Follow-up + 1 Admitted
- 713: Har Role login karo -> Sirf apna Menu dikhe, Mobile par 2 screen se zyada scroll nahi
