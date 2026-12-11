# Golden Tests - Audit Fix Pack - STORY-710 to 713

## Test 710-1 - Add Enquiry Opens Form
Steps: Receptionist login -> Sidebar Add Enquiry dabao
Expected: EnquiryForm khule, EnquiryList nahi khule

## Test 710-2 - List Me Bhi New Enquiry Dikhe
Steps: EnquiryList kholo, List bhari hui hai
Expected: Upar Right me + New Enquiry Button dikhe

## Test 710-3 - Empty State Button Form Khole
Steps: Enquiries khaali karke List kholo -> New Enquiry dabao
Expected: Form khule, List reload nahi ho

## Test 710-4 - Save Enquiry
Steps: Form me Student Name, Parent Name, Mobile 9876543210, Class 5, Source Walk-in, Follow-up 12 Dec 2026 dalo -> Save
Expected: Toast "Enquiry saved", List me nayi Enquiry dikhe

## Test 711-1 - Parent Ko School Totals Nahi Dikhe
Steps: Parent (Anil Singh) login karo
Expected: School Totals, Recent Admissions, All Fee Payments nahi dikhne chahiye

## Test 711-2 - Parent Ko Sirf Apna Bachcha Dikhe
Steps: Parent Dashboard kholo
Expected: Aarav ka Attendance, Fees Due 4000, Homework, Notices, Results dikhe

## Test 711-3 - Parent Dusre Bachche Ka Data Nahi Dekh Sakta
Steps: Parent login karke URL me dusre StudentId dalo -> GET /api/parent/child/<dusra-id>/fees
Expected: 403 aaye, Data na khule

## Test 711-4 - Parent Ko School-wide API Block Ho
Steps: Parent login karke GET /api/dashboard/school ya /api/fees/all karo
Expected: 403 aaye

## Test 712-1 - Seed Coherent Hai
Steps: npm run seed:demo chalao
Expected: Aarav Fees Total 12000, Paid 8000, Due 4000, Receipt R-101 me Name + Class + UPI dikhe

## Test 712-2 - Enquiries 3 Stage Me Hain
Steps: EnquiryList kholo
Expected: 1 New (Pooja), 1 Follow-up (Aman), 1 Admitted (Neha) - Sab Admitted nahi hone chahiye

## Test 712-3 - Teacher Ko Classes Dikhe
Steps: Teacher Priya login karo
Expected: Class 5-A dikhe, Khali nahi dikhe

## Test 712-4 - Seed Idempotent Hai
Steps: npm run seed:demo 2 baar chalao
Expected: Duplicate Students / Enquiries nahi bane, Same count rahe

## Test 713-1 - Har Role Ko Sirf Apna Menu Dikhe
Steps: Har Role se login karo - Teacher, Accountant, Receptionist
Expected: Teacher ko Admission / Fees Collection nahi dikhe, Accountant ko Admission / Homework nahi dikhe, Receptionist ko Fees Collection / Marks nahi dikhe

## Test 713-2 - Mobile Dashboard Short Hai
Steps: Mobile size (375px) me Dashboard kholo
Expected: Top 4 Cards + 1 List, 2 screen se zyada scroll nahi, Bottom Nav me 4 items hi hon

## Pass Criteria
710-1, 710-2, 710-3, 710-4, 711-1, 711-2, 711-3, 711-4 Pass hone chahiye - P0 Critical
712-1, 712-2, 712-3, 713-1 Pass hone chahiye - P1 Critical
