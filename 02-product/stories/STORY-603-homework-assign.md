# STORY-603 - Homework Assign + View
## Epic 06 - Dashboard

### As a
Teacher

### I Want
To assign Homework class-wise, so Student / Parent can see it.

### So That
- Homework ek jagah ho
- Jo bhool gaya usko bhi dikhe
- Due Date pata chale

## Acceptance Criteria
1. Assign Homework Form: Class (Required), Subject (Required), Title (Required), Description (Required), Due Date (Required, Future only), Attachment Link (Optional, sirf Link)
2. Due Date Past me -> Error: "Due Date aaj se aage honi chahiye"
3. Title / Description empty -> Error: "Title / Description required hai"
4. Homework List: Filter Class, Subject, Status - Active / Inactive, Search Title
5. Homework Card: Title, Subject, Class, Due Date, Assigned By, Status - Pending / Overdue (Due Date beet gaya toh Overdue Red me)
6. Homework Detail: Full Description, Attachment Link clickable
7. Inactive: Homework ko Inactive kar sakte hain, Delete nahi kar sakte

## Out of Scope
- Homework Submit - STORY-604
- Notification - STORY-605

## Data Model
- New: Homework - className, subject, title, description, dueDate, attachmentLink, assignedBy, status
- Do NOT modify existing models
- Migration: server/migrations/020-create-homework.js

## UI
- File: client/src/pages/HomeworkList.jsx
- Component: client/src/components/HomeworkCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/homework
- GET /api/homework?class=&subject=&status=
- GET /api/homework/:id
