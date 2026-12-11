# STORY-710 - Admissions Capture Fix - P0
## Epic 01 Admission - Audit Finding: Add Enquiry leads to List, not Form

### As a
Receptionist

### I Want
To click Add Enquiry and get a capture form, so no enquiry is missed.

### So That
"Capture every enquiry" promise works in demo + real school.

## Acceptance Criteria
1. Receptionist -> Sidebar Add Enquiry -> EnquiryForm khule, EnquiryList nahi
2. EnquiryList me upar Right me + New Enquiry Button hamesha dikhe, chahe list bhari ho ya khaali
3. Empty-state New Enquiry Button List reload nahi kare, Form khole - navigate('/enquiries/new') hona chahiye, navigate('/enquiries') nahi
4. Form Save -> Toast "Enquiry saved" -> List me nayi Enquiry dikhe, Follow-up date ke saath
5. Form Validation: Student Name, Parent Name, Mobile (10 digit Indian), Class, Source - Khali ho toh Save na ho, Error dikhe
6. Receptionist ko Enquiry Create permission ho - 706-707 Role Matrix se check karo

## Out of Scope
- Parent Dashboard - STORY-711
- Seed Data - STORY-712
- Role Menu - STORY-713

## Files To Check
- client/src/pages/EnquiryList.jsx - Button onClick fix karo
- client/src/pages/EnquiryForm.jsx - Form exist karta hai ya nahi, check karo
- client/src/App.jsx - Route /enquiries/new -> EnquiryForm, /enquiries/:id/edit -> EnquiryForm

## API
- POST /api/enquiries - Body: { studentName, parentName, mobile, class, source, followUpDate }
- GET /api/enquiries - List with status, followUpDate
