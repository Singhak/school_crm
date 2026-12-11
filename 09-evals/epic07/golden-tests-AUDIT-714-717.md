# Golden Tests - Audit Fix Pack 2 - STORY-714 to 717

## Test 714-1 - Teacher Login Shows Real Data
Steps: Demo Login -> Teacher Priya Sharma login karo
Expected: Upar "Priya Sharma - Teacher" dikhe, Class 5-A dikhe, Aarav / Ananya / Vikash dikhen, "No assigned classes" nahi dikhe, "Demo Admin" nahi dikhe

## Test 714-2 - Parent Login Can Inspect Child
Steps: Demo Login -> Parent Anil Singh login karo -> Aarav par click karo
Expected: Upar "Anil Singh - Parent" dikhe, Aarav dikhe, Aarav ka Attendance / Fees / Homework khule

## Test 714-3 - Receptionist Login Shows Real User
Steps: Demo Login -> Receptionist Ritu Verma login karo
Expected: Upar "Ritu Verma - Receptionist" dikhe, Enquiries + Follow-ups dikhen

## Test 714-4 - Role Switch Clears Old Session
Steps: Teacher login karo -> Logout -> Parent login karo
Expected: Purana Teacher ka data nahi dikhe, Naya Parent ka data dikhe, "Demo Admin" kabhi nahi dikhe

## Test 714-5 - Demo Login Disabled In Prod
Steps: ENV ENABLE_DEMO_LOGIN=false karke Login Page kholo
Expected: Demo Login Buttons nahi dikhne chahiye

## Test 715-1 - Dashboard Pending = List Pending
Steps: Receptionist Dashboard kholo -> Pending Follow-ups dekho -> EnquiryList kholo -> Pending filter dekho
Expected: Dono me 2 dikhe, Dono same hon

## Test 715-2 - Pending Definition Correct Hai
Steps: EnquiryList Pending filter kholo
Expected: Pooja (New) + Aman (Follow-up) dikhen, Neha (Admitted) nahi dikhe

## Test 715-3 - Dashboard Click Opens Same List
Steps: Dashboard me Pending par click karo
Expected: EnquiryList khule, Pending filter ke saath, Same 2 Enquiries dikhen

## Test 716-1 - Fee Initial State Shows Instruction
Steps: Fee Collection Page kholo, Student select mat karo
Expected: "Select a student to view fees" dikhe, Totals me `--` dikhe, Rs 0 nahi dikhe

## Test 716-2 - Fee After Select Shows Real Totals
Steps: Aarav select karo
Expected: Total 12000, Paid 8000, Due 4000 dikhe, History me 1 Payment dikhe

## Test 716-3 - Ananya Due 0 Is Real
Steps: Ananya select karo
Expected: Total 12000, Paid 12000, Due 0 dikhe - Ye Rs 0 real hai, isliye dikhega

## Test 717-1 - Mobile Receptionist Dashboard Compact Hai
Steps: Mobile 375px me Receptionist Dashboard kholo
Expected: Pehle Today's Follow-ups dikhen, KPI Cards 2-col compact dikhen, Enquiry List 1 screen ke andar dikhe, 2 screen se zyada scroll nahi ho

## Test 717-2 - Principal Nav Grouped Hai
Steps: Principal login karo -> Sidebar kholo
Expected: Nav Grouped dikhe - Overview, Admissions, Academics, Finance, People, Settings - Flat lambi list nahi dikhe, Group collapse / expand ho

## Test 717-3 - Mobile Bottom Nav 4 Items
Steps: Mobile me App kholo
Expected: Bottom Nav me 4 items hi hon - Home, Role Action, Notifications, Profile

## Pass Criteria
714-1, 714-2, 714-3, 715-1, 715-2, 716-1, 716-2 Pass hone chahiye - Critical
717-1, 717-2 Pass hone chahiye - P1 Critical
