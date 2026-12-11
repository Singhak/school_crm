# STORY-712 - Demo Seed Fix - P1
## Epic 02 + Epic 06 - Audit Finding: Demo records incoherent - Rs 2000, generic Student, Aarav Rs 0, no follow-ups, Teacher no classes

### As a
Demo Evaluator / School Owner

### I Want
To see one coherent story in demo, so workflows make sense.

### So That
Demo me Fees, Attendance, Enquiry, Teacher sab ek kahani lage, alag-alag dummy data na lage.

## Acceptance Criteria - Seed Data - Demo Public School, 2026-27
1. School: Demo Public School, 450 Students, Hindi + English Medium
2. Teachers: Priya Sharma -> Class 5-A, Rohit Verma -> Class 6-B
3. Students - 5 Students:
   - Aarav Singh - Class 5-A, Parent Anil Singh (9876543210) - Fees Total 12000, Paid 8000, Due 4000, Last Payment 5000 on 05 Dec 2026 via UPI, Receipt R-101
   - Ananya Sharma - Class 5-A - Fees Total 12000, Paid 12000, Due 0, Payment 12000 on 01 Dec 2026 via Cash
   - Rohan Gupta - Class 6-B - Fees Total 15000, Paid 5000, Due 10000, Payment 5000 on 03 Dec 2026 via Card
   - Sneha Verma - Class 6-B - Fees Total 15000, Paid 0, Due 15000, No Payment Yet
   - Vikash Yadav - Class 5-A - Fees Total 12000, Paid 6000, Due 6000
4. Enquiries - 3 Enquiries, alag stage:
   - Pooja Singh - Class 6 - Status New - Follow-up 12 Dec 2026 - Walk-in - Not Admitted
   - Aman Kumar - Class 5 - Status Follow-up - Follow-up 13 Dec 2026 - Phone - 2 baar baat hui
   - Neha Patel - Class 5 - Status Admitted - Admitted 10 Dec 2026 - Ab Student hai
5. Receipt me Student Name + Class + Parent Name + Payment Mode + Receipt No - Generic "Student" mat likho
6. Attendance Last 5 Days: Aarav 4/5, Ananya 5/5, Rohan 3/5
7. Homework: Class 5-A Maths Ch-4, Hindi Ch-2, Class 6-B Science Ch-5
8. Seed idempotent ho - npm run seed:demo dobara chalao toh duplicate na bane, same data aaye
9. Parent Charts: Last 7 Days Fees Collection dikhe - 01 Dec 12000, 03 Dec 5000, 05 Dec 5000 - Rs 0 nahi

## Files
- server/seed/demoSeed.js - Purana seed delete karke naya banao, Upar wali kahani ke hisab se
- server/package.json - Script: "seed:demo": "node server/seed/demoSeed.js"

## API
- No new API, Seed only
