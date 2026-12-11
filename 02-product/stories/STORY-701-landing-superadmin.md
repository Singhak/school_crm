# STORY-701 - Landing + Book Demo + Super Admin Create School
## Epic 07 - Auth + Onboarding + Notification

### As a
School Owner / Super Admin

### I Want
To see Landing Page, Book Demo, and Super Admin can create School, so fake Sign Up does not happen.

### So That
- School ko Product samajh aaye
- Sirf serious School hi andar aaye
- DB me fake data na aaye

## Acceptance Criteria
1. Landing Page Public: Hero, Features, Pricing, Demo Video, Testimonials, Book Free Demo Button
2. Book Demo Form: School Name (Required), Principal Name (Required), Mobile (Required, 10-digit), City, Students Count -> Save as Lead, Status New, Success Toast "Demo request received. We will contact you soon."
3. Super Admin Panel: Lead List dikhe, Filter Status New / Contacted / Approved / Rejected
4. Create School: Lead se Approve -> School Create: School Name + Principal Mobile -> System Onboarding Token Link banata hai (24h valid) -> WhatsApp par Link bheja jata hai (MVP: Log + DB Save)
5. Public Sign Up Blocked: /signup kholne par Error "Sign up is not available. Please book a demo." + Redirect / par
6. Empty State: No Leads -> Icon + "No leads yet" + Book Demo Button

## Out of Scope
- Onboarding Wizard - STORY-702
- OTP Login - STORY-703
- Google Login - STORY-704
- Notification Full - STORY-705 (is story me sirf Onboarding Link ka Log)

## Data Model
- New: Lead - schoolName, principalName, mobile, city, studentCount, status
- New: School - name, city, medium, totalStudents, onboardingToken, onboardingTokenExpiry, onboardingComplete=false, onboardingStep=1, createdBy
- Do NOT modify existing models
- Migration: server/migrations/022-create-lead-school.js

## UI
- File: client/src/pages/Landing.jsx, client/src/pages/BookDemo.jsx, client/src/pages/SuperAdminLeads.jsx
- Guideline: 11-design/ui-guidelines.md V3 Premium, Standard English Only

## API
- POST /api/leads
- GET /api/admin/leads
- POST /api/admin/schools
- GET /api/admin/schools
