# SKILL: skill-notification
## WhatsApp Reminder + Notification - School CRM MVP

> Ye Skill STORY-203 Due Reminder aur aage ke saare Reminder ke liye hai.
> MVP me WhatsApp se Reminder jayega, SMS / Email nahi.

---

## 1. Purpose

Jis Student ka Fee Due hai, uske Parent ko WhatsApp par Reminder bhejna.
Parent ka kaam WhatsApp se hi hoga MVP me.

## 2. Data Model

### FeeReminder Model - server/features/fees/fee-reminder-model.js
```
studentId: ObjectId - Student se Link, Data Copy mat karo
feeStructureId: ObjectId - FeeStructure se Link
dueAmount: Number - Kitna Due tha jab Reminder bheja
message: String - Kya Message bheja
channel: String - WhatsApp (MVP me sirf WhatsApp)
status: String - Sent / Failed / Pending
sentAt: Date
sentBy: String - Kisne bheja
```

**Rule:** Reminder ka Data DB me save hoga, taaki pata chale kis Parent ko kab Reminder bheja. Bina save kiye Reminder mat bhejo.

## 3. WhatsApp Rule - MVP Ke Liye

- MVP me Real WhatsApp API mat jodo, pehle Mock / Log se kaam chalao
- Real API ke liye alag Task hoga, abhi sirf Reminder ka Logic + UI banao
- Message Format Fixed Hoga, apne man se Message mat banao

**Message Template - Hindi + English:**
```
Namaste, {Parent Naam} ji,
{Student Naam} (Class {Class}) ki Fee Rs {DueAmount} due hai.
Kripya jald se jald Fee jama karwayein.
- {School Naam}
```

- Ek Student ko ek din me 1 se zyada Reminder mat bhejo
- Reminder bhejne se pehle Due check karo, Due 0 hai toh Reminder mat bhejo
- Parent ka Mobile 10 digit ka hona chahiye, nahi toh Reminder Failed hoga

## 4. API Pattern

- GET /api/fees/due?class=&minDue= - Due List - Kisne Fee nahi diya
- POST /api/fees/reminder/:studentId - Ek Student ko Reminder bhejo
- POST /api/fees/reminder/bulk - Sab Due wale ko Reminder bhejo (Max 50 ek baar me)
- GET /api/fees/reminder/history?studentId= - Kis Student ko kab Reminder bheja

**Response Format:**
```
Success: { success: true, data: {...} }
Error: { success: false, message: "Due 0 hai, Reminder nahi bheja" }
```

## 5. Business Rules - Guardrails

1. Due 0 hai toh Reminder mat bhejo
2. Ek din me ek Student ko 1 Reminder hi bhejo, Duplicate mat bhejo
3. Reminder bhejne se pehle Parent ka Mobile check karo, 10 digit nahi hai toh Failed mark karo
4. MVP me Real WhatsApp API mat jodo, Console / Log me Message dikhao + DB me Sent mark karo
5. Bulk Reminder me ek saath 50 se zyada mat bhejo
6. Reminder ka Data DB me save karo bina save kiye mat chhodo
7. Student / FeeStructure Model ko mat badlo

## 6. UI Pattern - 11-design ke saath

- UI Guideline: 11-design/ui-guidelines.md follow karo
- Stack: React + Tailwind, client/ me banegi, public/ me nahi
- File:
  - client/src/pages/FeeDueList.jsx
  - client/src/components/DueCard.jsx
  - client/src/services/feeService.js + notificationService.js
- Due List Page:
  - Search - Naam / Admission No se
  - Filter - Class wise, Due Amount wise
  - Har Card me: Student Naam, Class, Mobile, Total Fee, Paid, Due, Last Reminder Date, Reminder Button
  - Bulk Reminder Button - Upar hoga, sab Due wale ko ek saath bhejne ke liye
  - Reminder bhejne par Button Disable + Success Message Green me: `Reminder bhej diya`
- Component Standard: Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me, Primary Blue #1E40AF
- Layout: Mobile 1 Column, Desktop 2 Column

## 7. Eval - Kya Pass Hona Chahiye

- Due List me sirf Due wale Student dikhne chahiye, Due 0 wale nahi
- Reminder bhejne par DB me Entry banni chahiye
- Ek din me doosri baar Reminder bhejne par Error aana chahiye: `Aaj Reminder pehle hi bheja gaya hai`
- Due 0 wale ko Reminder bhejne par Error aana chahiye
- Bulk Reminder me 50 se zyada nahi bhejna chahiye

## 8. Common Mistakes - Ye Mat Karna

- Due 0 wale ko Reminder mat bhejo
- Ek hi Student ko baar-baar Reminder mat bhejo
- Real WhatsApp API abhi mat jodo
- Reminder ka Data save kiye bina mat chhodo
- Student ka Data Copy mat karo, sirf studentId rakho

## 9. Rule 8 - Teacher Scope Check
- `POST /api/notifications/send` me agar role `Teacher` hai toh `TeacherAssign` se Assigned Class verify karo
- Assigned Class ke bahar Notification bhejne par 403 Error: `"You can only send notification to your assigned classes."` aur DB me koi entry nahi banegi

## 10. Rule 9 - FCM Primary for PWA + WhatsApp Fallback (STORY-709)
- PWA users ko `channel: 'FCM'` par Firebase Admin SDK `send()` se Push bhejo
- Agar FCM Token na ho ya FCM send fail ho toh WhatsApp Fallback bhejo (`channel: 'WhatsApp'`)
- FCM Token kabhi logs me print mat karo, sirf DB (`User.fcmTokens`) me save karo
