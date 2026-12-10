Role: Builder Agent.

Context:
- UI Guideline: 11-design/ui-guidelines.md V2 Premium follow karo
- Existing Code: client/ me Frontend hai, server/ me Backend hai

Branch: feature/STORY-206-ui-premium

Task - Redesign Only, Naya Feature Mat Banao:
- Top Buttons wali Navigation hatao, Left Sidebar 260px banao
- Sidebar me: Logo - School CRM, Menu - Dashboard, Enquiry List, Student List, Fee Structure, Fee Collect, Due List, Reports, Har Menu me Lucide Icon hoga
- Topbar 64px banao: Left me Page Title, Right me Search + Profile
- Har List Page - Enquiry List, Student List, Fee Collect, Due List - ke upar 4 Stats Card banao: Total, New / Paid, Follow-up / Due, Admitted / Collection
- Search Card ko premium banao: Input me Search Icon, Radius 10px, Shadow-sm
- Empty State ko premium banao: Icon Circle + Title + Subtitle + Button, sirf text mat likho
- Card Radius 16px, Button Radius 10px, Shadow-sm, Hover par shadow-md
- Failed to fetch wale Error me Retry Button add karo

Constraints:
- Koi API, Model mat badlo, sirf UI badlo
- Color 11-design se bahar mat jao
- Dummy Data mat dalo

Acceptance:
- Enquiry List page sidebar ke saath khulna chahiye
- Stats Cards me sahi number aana chahiye
- Mobile par Sidebar Hamburger se khulni chahiye

Commit: [STORY-206] feat: premium UI with sidebar and stats cards