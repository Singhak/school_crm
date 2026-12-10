# Data Model - Epic 01 Admission

## Tables - Sirf Epic 01 Ke Liye

### enquiries
id, student_name*, dob, gender, class_seeking*, parent_name*, mobile* (10 digit), whatsapp_no, source*, previous_school, address, remark, status (new, followup, visited, admitted, lost, not_interested), followup_date*, lost_reason, assigned_to, created_at, updated_at

### students
id, admission_no* (unique, auto - ADM-2026-001), sr_no, name*, dob, gender, class_id*, section_id*, roll_no, guardian_name, mobile*, whatsapp_no, address, category, blood_group, photo_url, status (active, left, alumni), created_at, updated_at

### documents
id, student_id*, doc_type (birth_certificate, aadhar, tc, photo), file_url, file_size, uploaded_by, created_at
Rule: Ek student ke ek doc_type ka ek hi active document hoga, naya upload purane ko Replace karega.

### audit_logs - Epic 01 Ke Liye
id, user_id, action (enquiry_created, enquiry_converted, student_created), table_name, record_id, created_at

## Rules
- Admission No kabhi duplicate nahi hoga.
- Mobile 10 digit ka hoga.
- Follow-up Date aaj se pehle ki nahi hogi.
- Document 5 MB se zyada nahi hoga.
