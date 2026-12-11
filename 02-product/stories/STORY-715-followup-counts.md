# STORY-715 - Reconcile Follow-up Counts - P0
## Epic 01 - Audit: Dashboard 2 pending, List 1 Follow-up

### As a
Receptionist

### I Want
To see same pending count on Dashboard and List, so I trust the number.

### So That
Owner ko ye na lage ki kaunsa number sahi hai.

## Acceptance Criteria
1. Single Definition: Pending Follow-up = status IN [New, Follow-up] AND followUpDate <= today AND status NOT IN [Admitted, Cancelled]
2. Dashboard Pending = 2, List Pending Filter = 2 - Dono same hon
3. Pooja (New, Follow-up 12 Dec) + Aman (Follow-up, Follow-up 13 Dec) dono Pending me aayen
4. Neha (Admitted) Pending me nahi aaye
5. Dashboard me Pending par click karo toh EnquiryList khule, Pending filter ke saath, Same 2 Enquiries dikhen
6. List me Filter Buttons: All | Pending (2) | Today | Overdue | Admitted - Har Button ka count Dashboard se match kare

## Files
- server/utils/enquiryCounts.js (NEW) - Ek hi function, Dashboard + List dono isi ko use karenge
- server/features/enquiries/ - GET /api/enquiries?filter=pending
- client/src/pages/ReceptionistDashboard.jsx - Apna alag count mat karo, API se lo
- client/src/pages/EnquiryList.jsx - Filter Buttons + Counts

## API
- GET /api/enquiries?filter=pending
- GET /api/enquiries?filter=today
- GET /api/enquiries?filter=overdue
