# SKILL: skill-fees
## Fees - Fee Structure, Collection, Receipt, Due

> Ye Skill Epic 02 Fees ke saare Task ke liye hai: STORY-201, 202, 203, 204
> Agent ko is Skill ke bahar ka Fees wala logic nahi banana hai.

---

## 1. Purpose

School Fee set karna, Student se Fee lena, Receipt dena, Due dekhna.
Admission ke baad ka kaam hai. Student Model ko mat chhedo, Fees ka alag Model banega.

## 2. Data Model - Kya Banega

### FeeStructure Model - server/features/fees/fee-structure-model.js
```
className: String - jaise "Class 1", "Class 5"
academicYear: String - jaise "2026-27"
feeItems: [{ name: String, amount: Number, type: String }]
  - name: Tuition / Admission / Exam / Transport / Annual
  - amount: Number, 0 se zyada hona chahiye
  - type: monthly / yearly / one-time
totalAmount: Number - feeItems ka sum, Auto Calculate hoga, User khud se nahi bharega
isActive: Boolean - default true
createdAt, updatedAt
```

### FeePayment Model - server/features/fees/fee-payment-model.js
```
studentId: ObjectId - Student se Link, Student ka Data Copy mat karo
feeStructureId: ObjectId - FeeStructure se Link
amountPaid: Number - 0 se zyada, Due se zyada nahi
paymentMode: String - Cash / UPI / Card
receiptNo: String - Auto Generate, Unique, Format: REC-2026-0001
paymentDate: Date - default aaj ki date
remark: String - Optional
collectedBy: String - Kisne Fee li
createdAt
```

### Due Calculation - Formula
```
Total Fee = FeeStructure.totalAmount - jahan student ka class match hota hai
Paid = Sum of FeePayment.amountPaid for that studentId
Due = Total Fee - Paid
Due kabhi Negative nahi hoga
```

**Rule:** Due ko DB me store mat karo, har baar Calculate karo. Store karoge toh galat ho jayega jab Payment hogi.

## 3. API Pattern

- POST /api/fees/structure - Naya Fee Structure
- GET /api/fees/structure?class=&year= - List
- GET /api/fees/structure/:id - Detail
- PUT /api/fees/structure/:id - Edit
- GET /api/students/:id/fees - Student ka Fee Detail - Total, Paid, Due
- POST /api/fees/collect - Fee Collect
- GET /api/fees/receipt/:id - Receipt Data
- GET /api/fees/payments?studentId= - Payment History

**Response Format - Sab API me same hoga:**
```
Success: { success: true, data: {...} }
Error: { success: false, message: "Due se zyada Fee nahi le sakte" }
```

## 4. Business Rules - Guardrails

1. FeeStructure ka totalAmount User nahi bharega, System feeItems ka sum karke banayega
2. FeePayment ka amountPaid 0 se zyada hona chahiye
3. FeePayment ka amountPaid Due se zyada nahi hona chahiye, zyada hone par Error: `Due se zyada Fee nahi le sakte`
4. ReceiptNo Duplicate nahi hona chahiye, Auto Generate hoga, User khud se nahi bharega
5. Student Model ko mat badlo, Admission Model ko mat badlo
6. Ek Student ka Fee doosre Student me mat jodo
7. Payment Delete mat karo, Galat Payment hone par Correction Entry banao, Delete nahi
8. Dummy Data mat dalo

## 5. UI Pattern - 11-design ke saath

- UI Guideline: 11-design/ui-guidelines.md follow karo
- Stack: React + Tailwind, client/ me banegi, public/ me nahi
- File:
  - client/src/pages/FeeStructure.jsx
  - client/src/pages/FeeCollect.jsx
  - client/src/components/Receipt.jsx
  - client/src/services/feeService.js
- FeeStructure Page:
  - Class Select, Year Select, Fee Items List, Har Item ka Amount Input, Add Item Button, Total Auto
- FeeCollect Page:
  - Student Search - Naam / Admission No se
  - Student Detail - Naam, Class, Total Fee, Paid, Due
  - Payment Form - Amount Input, Payment Mode Select - Cash / UPI / Card, Remark, Collect Button
  - Receipt - School Naam, Student Naam, Class, Receipt No, Date, Amount, Payment Mode, Print Button
- Component Standard: Button 44px, Input 44px, Radius 8px, Label upar, Error neeche Red me, Primary Blue #1E40AF
- Layout: Mobile 1 Column, Desktop 2 Column

## 6. Eval - Kya Pass Hona Chahiye

- FeeStructure bana kar List me dikhna chahiye
- Total Amount Auto Calculate hona chahiye
- Student se Fee Collect karne par Due kam hona chahiye
- Receipt me sahi Amount + Receipt No aana chahiye
- Due se zyada Fee lene par Error aana chahiye
- Receipt No Duplicate nahi hona chahiye

## 7. Common Mistakes - Ye Mat Karna

- Due ko DB me store mat karo
- ReceiptNo ko User se mat bharwao
- Total Amount ko User se mat bharwao
- Student ka Data FeePayment me Copy mat karo, sirf studentId rakho
- Payment ko Delete mat karo

---

## 8. Kaunsi Story Konsi Skill Use Karegi

- STORY-201 Fee Structure -> skill-fees + skill-ui-form
- STORY-202 Fee Collect + Receipt -> skill-fees + skill-ui-form
- STORY-203 Due List + Reminder -> skill-fees + skill-ui-form
- STORY-204 Collection Report -> skill-fees + skill-ui-form

Sab Fees wali Story ke liye ek hi Skill hai: skill-fees
Alag-alag Skill banane ki zaroorat nahi hai.
