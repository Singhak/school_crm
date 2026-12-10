# School CRM - UI Guidelines
## Master File - Sabko Yahi Follow Karna Hai

> Agent aur Developer dono ke liye rule: Is file ke bahar ka color, font, ya component use mat karo.
> Agar is file me kuch nahi likha hai, to Team Lead se pucho, apne man se mat banao.

---

## 1. Stack - Kya Use Karenge

- **Framework:** React + Vite
- **CSS:** Tailwind CSS
- **Font:** Inter + Noto Sans (Hindi + English dono ke liye)
- **Icons:** Lucide Icons (agar zaroorat ho)
- **Freedom Nahi Hai:** Bootstrap, Material UI, Vanilla CSS, public/ me HTML use karna mana hai
- **UI Kahan Banegi:** `src/pages/` + `src/components/` me, `public/` me kabhi nahi

## 2. Color System - Yahi Color Chalenge

### Primary Colors
| Use | Tailwind | Hex | Kahan Use Hoga |
|-----|----------|-----|----------------|
| Primary | bg-blue-700 | #1E40AF | Main Button, Header, Active Tab |
| Primary Hover | bg-blue-800 | #1E3A8A | Button par mouse le jane par |
| Secondary | bg-amber-500 | #F59E0B | Highlight, Badge, Accent |
| Background | bg-slate-50 | #F8FAFC | Pure Page ka Background |
| Card | bg-white | #FFFFFF | Form, Card ka Background |
| Border | border-slate-200 | #E2E8F0 | Input, Card ka Border |

### Text Colors
| Use | Tailwind | Hex |
|-----|----------|-----|
| Heading | text-slate-900 | #0F172A |
| Normal Text | text-slate-700 | #334155 |
| Light Text | text-slate-500 | #64748B |
| Error | text-red-600 | #DC2626 |
| Success | text-green-600 | #16A34A |

### Status Colors - Enquiry / Admission me
| Status | Background | Text |
|--------|------------|------|
| New | bg-blue-100 | text-blue-800 |
| Follow-up | bg-amber-100 | text-amber-800 |
| Admitted | bg-green-100 | text-green-800 |
| Rejected | bg-red-100 | text-red-800 |

**Rule:** Ek screen me 3 se zyada color mat use karo. Pink, Purple, Green Button apne man se mat banao.

## 3. Typography

- **Heading 1 (Page Title):** 24px, Bold, text-slate-900
- **Heading 2 (Section):** 18px, Semi-Bold, text-slate-900
- **Label:** 14px, Medium, text-slate-700, Input ke upar hoga
- **Input Text:** 14px, text-slate-900
- **Error Text:** 12px, text-red-600, Input ke neeche hoga
- **Button Text:** 14px, Semi-Bold, text-white
- **Hindi Label:** Label me English + Hindi likh sakte ho, jaise `Student Naam / छात्र का नाम`

## 4. Component Standard - Har Form Me Same

### Button
- Height: 44px
- Radius: 8px (rounded-lg)
- Primary Button: bg-blue-700, text-white, hover:bg-blue-800
- Secondary Button: bg-white, border-slate-200, text-slate-700
- Disabled: opacity-50, click nahi hoga, Save par disable hoga taaki duplicate na bane
- Full Width Mobile par, Auto Width Desktop par

### Input / Select / Date
- Height: 44px
- Radius: 8px
- Border: 1px solid #E2E8F0
- Focus: border-blue-700 + ring-1 ring-blue-700
- Placeholder: text-slate-400, jaise `Student ka naam likho`
- Required Field: Label ke baad `*` Red me

### Form Layout
- Label hamesha Input ke upar hoga, side me nahi
- Error hamesha Input ke neeche Red me hoga
- Mobile ( < 768px ): 1 Column
- Desktop ( >= 768px ): 2 Column, gap 16px
- Form Card: bg-white, rounded-xl (12px), shadow-sm, padding 16px / 24px

### Card - List Ke Liye
- Background: bg-white, Radius: 12px, Border: border-slate-200, Shadow: shadow-sm
- Padding: 16px
- Card me: Naam Bold 16px, baaki detail 14px text-slate-500
- Card ke right me Status Badge hoga

### Page Layout
- Desktop: Sidebar 240px (Left) + Topbar 64px + Content max-width 1200px
- Mobile: Sidebar hide, Topbar 64px, Content full width, padding 16px
- Page Background: bg-slate-50 hamesha
- Topbar: bg-white, border-b, Title left, User Name right

### Table / List
- Header: bg-slate-50, text-slate-700, 14px Semi-Bold
- Row: bg-white, border-b border-slate-100, hover:bg-slate-50
- Empty State: `Koi Enquiry nahi mili` + ek Button `Nayi Enquiry Add Karo`

## 5. Form Rules - Har Form Me

1. Required field me `*` lagega
2. Mobile 10 digit ka check hoga, galat hone par neeche Red Error: `Mobile No 10 digit ka hona chahiye`
3. Save par Button disable hoga, dobara click se duplicate entry nahi banegi
4. Save hone par Success Message Green me: `Enquiry Save ho gayi`
5. Dummy Data kabhi mat dalo

## 6. Agent Ke Liye Prompt Me Kya Likha Jayega

Har UI wale Prompt me ye line add karo:

```
UI Guideline:
- File: 11-design/ui-guidelines.md follow karo
- CSS: React + Tailwind CSS, public/ me mat banao
- Color: Primary Blue #1E40AF, Secondary Amber #F59E0B, Error Red #DC2626, apna color mat banao
- Component: Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me
- Layout: Mobile 1 Column, Desktop 2 Column
```

## 7. Team Lead Check - PR Me Kya Dekhna Hai

- [ ] Color guideline wala hai ya apna color banaya hai?
- [ ] Button / Input ka size 44px hai?
- [ ] UI src/pages me hai ya public/ me hai?
- [ ] Mobile par 1 Column dikh raha hai?
- [ ] Error neeche Red me dikh raha hai?
- [ ] Dummy Data to nahi dala hai?

Agar koi bhi point fail hai, to PR Reject kar do.

---

## 8. Folder Note - 06 Me Agent, 11 Me Design

Is repo me `06-agents/` me Agent ki files hain.
Ye file `11-design/` me hai, dono alag folder hain, isliye takrayenge nahi.
Agent wali file ko mat chhedo, Design wali file ko Agent padhega.

Prompt me hamesha `11-design/ui-guidelines.md` likhna hai, `06-design` mat likhna.
