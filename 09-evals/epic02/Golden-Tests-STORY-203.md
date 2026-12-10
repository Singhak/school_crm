# Golden Tests - STORY-203 - Due List + WhatsApp Reminder
## Epic 02 - Fees

> Ye Eval TASK-203 ke liye hai. Saare Test Pass hone chahiye, tabhi PR Merge hoga.

## Test Setup
- Docker se DB chal raha hai: docker compose up -d
- Server: server/ me npm run dev - http://localhost:5000
- Client: client/ me npm run dev - http://localhost:5173
- Test Data:
  - Student A: Class 1, Total Fee 5000, Paid 3000, Due 2000 -> Due List me aana chahiye
  - Student B: Class 1, Total Fee 5000, Paid 5000, Due 0 -> Due List me NAHI aana chahiye
  - Student C: Class 2, Total Fee 6000, Paid 0, Due 6000 -> Due List me aana chahiye

## Test 1 - Due List Me Sirf Due Wale Dikhne Chahiye
Steps: FeeDueList Page kholo, List check karo
Expected: Student A Due 2000 dikhe, Student C Due 6000 dikhe, Student B NAHI dikhe
Fail If: Student B dikh raha hai

## Test 2 - Search + Filter Kaam Kare
Steps: Search Box me Student A ka Naam likho, Class Filter me Class 1 select karo
Expected: Sirf Student A dikhe, Student C nahi dikhe

## Test 3 - Single Reminder Bhejne Par DB Entry Bane
Steps: Student A ke Card par Reminder Button dabao, Success Message check karo, DB / History check karo
Expected: Success Green me "Reminder bhej diya", Button Disable ho, FeeReminder me Entry bani ho: studentId = Student A, dueAmount = 2000, status = Sent, channel = WhatsApp
Fail If: DB me Entry nahi bani, ya Button dobara click ho raha hai

## Test 4 - Ek Din Me Doosri Baar Reminder Par Error Aaye
Steps: Student A ko Reminder bhej diya (Test 3 me), Dobara usi Student ko Reminder bhejo
Expected: Error aaye "Aaj Reminder pehle hi bheja gaya hai", DB me doosri Entry NAHI banni chahiye

## Test 5 - Due 0 Wale Ko Reminder Par Error Aaye
Steps: Student B (Due 0) ko Reminder bhejne ki koshish karo - API se direct bhi try karo
Expected: Error aaye "Due 0 hai, Reminder nahi bheja", DB me Entry NAHI banni chahiye

## Test 6 - Bulk Reminder - Max 50
Steps: Bulk Reminder Button dabao, Check karo kitne Reminder bheje gaye
Expected: Max 50 Reminder bheje jayein, Har Due wale ko 1 Reminder jaye, Due 0 wale ko NAHI jaye

## Test 7 - UI Premium Check - 11-design V2
Steps: FeeDueList Page kholo
Expected: Left Sidebar 260px dikhe, Top Buttons nahi hone chahiye, Upar 4 Stats Card dikhe: Total Due, Due Students, Paid Students, Reminder Sent Today, Har Card me Icon ho, Empty State me Icon + Title + Button ho, Mobile 1 Column, Desktop 2 Column

## Test 8 - Failed To Fetch Nahi Aana Chahiye
Steps: Page Reload karo
Expected: "Failed to fetch" Error NAHI aana chahiye. Agar Server band hai toh Retry Button ke saath Error dikhe, khaali page nahi

## Pass Criteria
- Test 1, 3, 4, 5 Pass hone chahiye - Ye Critical hain
- Test 2, 6, 7, 8 Pass hone chahiye - Ye UI / UX ke liye hain
- Koi bhi Test Fail hai toh PR Merge mat karo
