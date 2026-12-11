# 11-design / UI Guidelines — V3 Premium
## School CRM — Single Source of Truth for UI

> **Rule:** Agar is file aur kisi purani prompt me conflict ho, toh **ye file jeetegi**.
> Har developer, har PR, har nayi screen ko is file ko follow karna hai.
> Is file ko follow na karne wali PR reject hogi.

**Version:** V3
**Last Updated:** 2026-12-11
**Stack:** React + Tailwind, client/ only. NO public/, NO Bootstrap, NO Material, NO Vanilla CSS.

**What changed in V3:**
- V2 Premium + Collapsible Sidebar + Light/Dark Theme + Mobile Bottom Nav added
- Language Rule: Standard English Only — No Hinglish
- Error Rule: No big red banner. 401 = Redirect, Server Down = Toast

---

## 1. Core Principles

1. **CRM, not Form:** Har page CRM jaisa lage — stats, list, actions ek saath dikhen. Khali form jaisa page mat banao.
2. **One Pattern Everywhere:** Ek page perfect karo, usi `StatsCard + Filter Pills + Table/Card + Empty State` ko sab pages par reuse karo.
3. **No Hardcoded Data:** Sab kuch API / DB se aana chahiye. Mock data sirf design mockup me allowed hai, code me nahi.
4. **No Big Error Banner:** Error ke liye bada red box kabhi mat banao. Section 8 dekho.
5. **English Only:** User ko dikhne wala har text Standard English me hoga. Section 7 dekho.

---

## 2. Layout

### Desktop (>= 1024px)
- **Sidebar:** 260px expanded / 72px collapsed
- **Topbar:** 64px height, sticky
- **Content:** Sidebar ke right me, padding 24px, max-width 1280px, background #F8FAFC (Light) / #0F172A (Dark)
- **No Top Buttons:** Page ke top me alag se buttons ka row mat banao. Actions table ke andar ya filter ke right me honge.

### Tablet (768px - 1023px)
- Sidebar collapsed 72px rail rahegi, content 2 column.

### Mobile (< 768px)
- Sidebar hide hogi.
- **Bottom Nav** dikhega — Fixed bottom, 64px height, 5 items: Home, Enquiry, Students, Fees, More
- Active item: Blue icon + Blue label. Inactive: Grey.
- Content 1 column, padding 16px.
- Table mobile par **Card List** ban jayegi, table nahi dikhegi.

---

## 3. Sidebar — Collapsible Premium

### Expanded — 260px
- Logo top par: Icon 40px + "School CRM" + "v2.1.0" small grey text
- Grouping mandatory hai:
  - **MAIN:** Dashboard
  - **ADMISSION:** Enquiry List, Student List
  - **TEACHER:** Teacher List, Class Assign, Timetable, Teacher Leave, Teacher Report, Teacher Ledger
  - **ATTENDANCE:** Attendance, Attendance Report, Absent Alerts, Leave Requests
- Section heading: 11px, UPPERCASE, letter-spacing 1px, Grey #64748B
- Item: Icon 20px + Label 14px, padding 12px 16px, radius 12px
- Active item: Background #1E40AF, Text White, Icon White
- Inactive: Text #334155 (Light) / #CBD5E1 (Dark), Hover: Light Blue background #EFF6FF

### Collapsed — 72px Rail
- Sirf icons dikhenge, labels hide honge.
- **Sabhi icons dikhne chahiye, koi icon hide nahi hoga.**
- Hover par **Tooltip** dikhega: White/Dark card, label + shortcut. Example: Hover on Enquiry icon → Tooltip "Enquiry List"
- Active icon: Blue background 44px circle/box, white icon.
- Bottom me Collapse/Expand button: Circular button with `<` / `>` arrow.
- State `localStorage` me save hoga: `sidebar-collapsed = true/false`. Refresh ke baad bhi same state rahega.

### File
- `client/src/components/Sidebar.jsx`
- `client/src/components/BottomNav.jsx` (mobile ke liye)

---

## 4. Theme — Light + Dark Both

- Toggle Topbar me hoga: Sun / Moon icon, pill switch.
- **Both themes rahenge.** Sirf ek theme mat rakho.
- Choice `localStorage` me save hogi: `theme = light/dark`. Refresh ke baad bhi same theme rahega.
- Implementation: Tailwind `dark:` class + `document.documentElement.classList` toggle. CSS variables use karo, hardcoded hex component me mat likho.

| Token | Light | Dark |
|---|---|---|
| Background | #F8FAFC | #0F172A |
| Card | #FFFFFF | #1E293B |
| Border | #E2E8F0 | #334155 |
| Text Primary | #0F172A | #FFFFFF |
| Text Secondary | #64748B | #94A3B8 |
| Primary Blue | #1E40AF | #2563EB |
| Sidebar Expanded | #FFFFFF | #0F172A |
| Sidebar Collapsed Rail | #FFFFFF | #0F172A |

- Dark me text contrast check karo — Light grey on dark blue nahi chalega.
- Images / Charts dono theme me readable hone chahiye.

### File
- `client/src/context/ThemeContext.jsx`

---

## 5. Colors — Fixed Palette, Apne Man Se Mat Banao

- **Primary:** #1E40AF (Blue) — Buttons, Active Sidebar, Links
- **Success:** #16A34A (Green) — Converted, Checked, Success
- **Warning:** #EA580C (Orange) — Follow-up, Pending
- **Danger:** #DC2626 (Red) — Sirf icon / badge me, bada background kabhi nahi
- **Info:** #2563EB (Blue) — New, Info
- **Purple:** #7C3AED — In Progress, Homework
- **Grey:** #64748B — Secondary text, Inactive

### Status Pills — Fixed Mapping
- New = Blue pill
- Follow-up = Orange pill
- Converted / Checked / Paid = Green pill
- In Progress = Purple pill
- Closed / Inactive / Lost / Absent = Grey / Red pill (context ke hisab se)
- Pill: radius full, padding 4px 12px, font 12px, font-weight 600

---

## 6. Typography + Spacing

- **Font:** Inter, system fallback.
- **Page Title:** 24px, Bold, #0F172A / White
- **Section Title:** 16px, Semi-Bold
- **Card Title:** 14px, Semi-Bold
- **Body:** 14px, Regular
- **Small / Secondary:** 12px, Regular, Grey
- **Labels:** 12px, Medium, upar, Grey
- **Card Radius:** 16px
- **Input / Button Radius:** 8px (Input), 10px (Button)
- **Button Height:** 44px (Primary), 36px (Small / Toast)
- **Input Height:** 44px
- **Gap:** Cards ke beech 16px, Sections ke beech 24px
- **Shadow:** Soft — `0 1px 3px rgba(0,0,0,0.08)` — Heavy shadow mat lagao.

---

## 7. Language — Standard English Only (V3 New Rule)

### Rule — Mandatory, PR Reject Reason
- **User ko dikhne wala har text Standard English me hoga. Hinglish bilkul banned hai.**
- Ye rule headings, buttons, placeholders, toasts, errors, empty states, filters, confirm dialogs — sab par lagu hai.
- Developer ka code comment Hinglish me ho sakta hai, par UI string kabhi nahi.

### Banned Words in UI
`chahiye, karo, nahi, ho gaya, bhejo, dikhe, mat karo, pls, plz, u, ur`

### Writing Rules
- **Spelling:** US English. Organization (not Organisation), Color (not Colour).
- **Headings:** Title Case. Example: "Enquiry List", "Student Details"
- **Messages:** Sentence case + full stop. Example: "Data saved successfully."
- **Buttons:** Title Case, 1-2 words. Example: "Save", "Add Enquiry", "Retry", "Log In"
- **Placeholders:** Sentence case. Example: "Search by name, phone, or class..."
- **Empty States:** Title + one line + button. Example: Title "No Enquiries Found" / Text "No enquiries match your filters." / Button "Add Enquiry"
- **Never mix Hindi + English in one sentence.**

### Central File — Mandatory
- Sab strings ek jagah se aayenge:
- `client/src/constants/messages.js`
```js
export const MESSAGES = {
  AUTH_SESSION_EXPIRED: "Your session has expired. Please log in again.",
  SERVER_UNREACHABLE: "Unable to connect to the server. Please try again.",
  NO_ENQUIRIES: "No enquiries found.",
  DUPLICATE_HOMEWORK: "This homework has already been submitted."
}
```
- Kisi bhi page me hardcoded Hinglish string mili toh PR reject.

### Standard Copy Mapping — Yahi Use Karo

| Old Hinglish | New Standard English |
|---|---|
| Login chahiye | Login Required |
| Session khatam ho gaya, dobara login karein | Your session has expired. Please log in again. |
| Server chal raha hai? Check karo | Unable to connect to the server. Please try again. |
| Failed to fetch | Unable to load data. Please try again. |
| Koi Enquiry nahi mili / Abhi koi Enquiry nahi hai | No enquiries found. |
| Title / Message required hai | Title and message are required. |
| Due Date aaj se aage honi chahiye | Due date must be in the future. |
| Homework pehle se Submit ho chuka hai | This homework has already been submitted. |
| Submit ke baad Edit nahi kar sakte | You cannot edit after submitting. |
| Checked Homework par Submit nahi kar sakte | You cannot submit a checked homework. |
| Reason required for correction | A reason is required for correction. |
| Notification pehle hi bheja gaya hai | Notification has already been sent. |
| Delete nahi kar sakte | Deletion is not allowed. |
| Data save ho gaya | Data saved successfully. |
| Koi data nahi hai | No data available. |
| Search karo | Search |
| Login karein | Log In |

---

## 8. Errors — No Big Red Banner (V3 New Rule)

### Banned Pattern
- Full-width bada red/maroon banner kabhi mat banao. Wo page ko dhakel deta hai aur premium feel kharab karta hai.
- Login error aur Server error ko ek banner me mix mat karo.

### Correct Pattern — 3 Cases

**Case 1: 401 / Login Required — Redirect, Banner Mat Dikhao**
- API se 401 aaye toh list page par banner MAT dikhao.
- Seedha `/login` par redirect karo.
- Login page par chota toast dikhao: "Your session has expired. Please log in again."
- Token clear karo.
- Implementation: `client/src/services/api.js` me axios interceptor.

**Case 2: Server Down / Network Error — Small Toast + Retry**
- Bada banner HATAO. Top-right (desktop) / Bottom (mobile) me chota toast dikhao, max width 360px.
- Toast: Title "Unable to connect to the server." / Text "Please try again." / Button "Retry" (Blue, 36px)
- Toast 5 sec me auto-hide ho. Retry dabane par API dobara call ho.
- Peeche list ka skeleton / empty table dikhta rahe, page khali mat karo.
- File: `client/src/components/Toast.jsx` — sab pages me same component reuse hoga.

**Case 3: No Data — Empty State, Error Mat Dikhao**
- API success hai aur data 0 hai toh error mat dikhao.
- Empty State: Icon + Title + Text + Button. Example: "No Enquiries Found" + "Add Enquiry" button.

### Toast Spec
- Light: White bg, Grey border #E2E8F0, Dark text
- Dark: #1E293B bg, White text, Border #334155
- Red sirf icon me use karo, poora background red mat karo.

---

## 9. Components — Standard Patterns

### StatsCard
- Mandatory fields: Label + Value + Icon + Trend
- Label ke bina card mat dikhao. Value 0 bhi ho toh label dikhna chahiye.
- Layout: Icon top-left with colored bg (Blue/Green/Orange/Purple alag-alag), Label 12px Grey, Value 28px Bold, Trend 12px Green/Red: "+12% this week"
- Example: "Total Enquiries / 128 / +12% this week"
- File: `client/src/components/StatsCard.jsx`

### Filter Bar
- Bade-bade input mat banao. **Pill Filters** use karo, ek line me.
- Example: All | New | Contacted | Qualified | Lost | [Filters] [More]
- Active pill: Blue bg, White text. Inactive: White bg, Grey border.
- Right me: "Clear all" text button.

### Table (Desktop) / Card List (Mobile)
- Desktop Table columns: Avatar + Name + Class | Contact (Phone + Email) | Status Pill | Follow-up Date | Action (View / Call)
- Row hover: Light Blue bg #EFF6FF
- Avatar: Circle 36px, Initials (AS, RK), alag-alag pastel bg
- Mobile: Har row ek Card ban jayegi: Avatar + Name + Status Pill upar, Phone + Follow-up neeche, Call / View buttons bottom me full width.
- Pagination neeche: "Showing 1-5 of 128 enquiries" + Prev / Next
- File: `client/src/components/DataTable.jsx` + `EnquiryCard.jsx`

### Forms
- Label upar, Input 44px, Error neeche Red 12px me.
- Required field par `*` lagao.
- Submit button: 44px, Blue #1E40AF, White text, Full width mobile par, Right-aligned desktop par.
- Success ke baad form clear + Toast "Data saved successfully."

### Empty State
- Icon 48px Grey + Title 16px + Text 14px Grey + Button Blue
- Sirf text "No data" mat dikhao.

---

## 10. Do / Don't Checklist — PR Review Me Check Karo

**Do:**
- [ ] Sidebar 260px / 72px, icons hamesha visible, tooltip on collapse
- [ ] Light + Dark dono theme, toggle + localStorage persist
- [ ] StatsCard me Label + Value + Trend
- [ ] Filter pills, Status pills fixed colors
- [ ] Toast for server error, Redirect for 401, Empty State for no data
- [ ] All UI text from `messages.js`, Standard English only
- [ ] Mobile: Bottom Nav + Card List + 1 column

**Don't:**
- [ ] Bada red banner mat banao
- [ ] Hinglish UI text mat likho
- [ ] StatsCard bina label ke mat dikhao
- [ ] Apne man se color mat banao
- [ ] public/ me file mat banao, Bootstrap/Material/Vanilla CSS mat use karo
- [ ] Hardcoded data mat rakho
- [ ] Login + Server error ko mix mat karo

---

## 11. How to Use This File in Prompts

Har naye TASK prompt me ye line add karo:
> "Follow 11-design/ui-guidelines.md V3 Premium strictly. If any old prompt says Hinglish or big red banner, ignore it — V3 wins."

Agar koi developer V3 follow nahi karta, toh PR me comment karo:
> "V3 Violation: [Section Number] — Fix and resubmit."
