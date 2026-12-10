# API List - Epic 01 Admission

## Enquiry APIs
POST /api/enquiries - Enquiry banao
GET /api/enquiries?status=&search= - List dekho
GET /api/enquiries/:id - Ek enquiry dekho
PUT /api/enquiries/:id/followup - Follow-up + Remark + Next Date
PUT /api/enquiries/:id/visit - Visit mark karo
PUT /api/enquiries/:id/lost - Lost + Reason
GET /api/enquiries/today-followup - Aaj ki follow-up list
GET /api/enquiries/overdue - Overdue list

## Admission + Student APIs
POST /api/admissions - Enquiry se Admission banao, body me enquiry_id
GET /api/students?class_id=&section_id=&search= - Student list
GET /api/students/:id - Student profile
PUT /api/students/:id - Student update

## Document APIs
POST /api/students/:id/documents - Document upload
GET /api/students/:id/documents - Document list
GET /api/students/:id/documents/pending - Pending list

## Response Format - Sab API Me Same
Success: { success: true, data: {}, message: "" }
Error: { success: false, error: { code: "", message: "" } }

## Role Check - Har API Par
- Enquiry Create: Admin, Principal
- Follow-up: Admin, Principal
- Admission: Admin, Principal
- Student View: Admin, Principal, Teacher (apni class ka)
