# STORY-717 - Reduce Mobile Scrolling - P1
## Epic 06 + Epic 07 - Audit: 4 large Receptionist KPI cards push list down, Principal nav long

### As a
Receptionist / Principal on Mobile

### I Want
To see follow-up work first without scrolling 2 screens, and grouped nav.

### So That
Mobile par kaam aasan lage, KPI dekhne ke liye List ko dhundhna na pade.

## Acceptance Criteria
1. Mobile (375px) Receptionist Dashboard: Pehle Today's Follow-ups List dikhe, Uske baad KPI Cards 2-col compact dikhen, Enquiry List 1 screen ke andar dikhe
2. KPI Cards Mobile par Compact hon: Sirf Number + Label, Bada icon / Bada text nahi, Full-width stack nahi
3. Desktop par 4 Cards ka layout same rahe, Mobile par hi Compact ho - @media (max-width: 768px) me chhota karo
4. Principal Nav Grouped dikhe: Overview, Admissions, Academics, Finance, People, Settings - Har Group collapsible ho, Default me Overview + Admissions khula ho
5. Mobile Bottom Nav: Home, Role Action (Enquiry / Fees / Classes), Notifications, Profile - 4 hi items

## Files
- client/src/pages/ReceptionistDashboard.jsx - KPI 2-col compact + Order badlo
- client/src/components/Sidebar.jsx - Principal Nav Grouped + Collapsible
- client/src/components/MobileNav.jsx - Bottom Nav 4 items
