# FIREBASE AUTH + FCM - Setup Guide + Decision
## School CRM - Epic 07 Add-on - 701-705 DONE, 706-708 Pending, Ye Uske Baad 709 Hai
## Date: 11 Dec 2026

> Firebase sirf Auth + FCM ke liye hai.
> DB abhi bhi MongoDB hi rahega, Firestore me School Data mat rakho.

---

## 1. DECISION - Kya Firebase Karega, Kya Nahi Karega

| Kaam | Firebase Karega? | Kahan Hoga? |
|---|---|---|
| Phone OTP - Send + Verify | YES | Firebase Auth - Phone Provider |
| Google Login | YES | Firebase Auth - Google Provider |
| Session / ID Token | YES | Firebase ID Token (1 hour), Backend verify karega |
| FCM Push - Send | YES | Firebase Cloud Messaging - Admin SDK |
| FCM Token Save | YES - Client se aayega | MongoDB User.fcmTokens me save hoga |
| School Data - Student, Fees, Attendance | NO | MongoDB hi rahega, Firestore mat use karo |
| WhatsApp Notification - Fees, Absent, Result | NO | WABA hi rahega, FCM uska replacement nahi hai |
| Role / Permission / Assigned Class Check | NO | Backend MongoDB me hi hoga, Firebase me nahi |

### Why This Design?
- Firebase Auth = Login ka jhanjhat khatam - OTP store, hash, expiry, resend, reCAPTCHA sab Google sambhalega
- MongoDB = School Data ka Source of Truth rahega, 701-705 ka code todega nahi
- FCM + WhatsApp dono chahiye - FCM PWA wale ko, WhatsApp usko jiske paas App nahi hai

---

## 2. COST - Pehle Se Samajh Lo, Baad Me Bill Na Aaye

### Firebase Auth
- Email / Google / Social Login: 50,000 MAU tak FREE, uske baad $0.0055 / MAU
- Phone OTP (SMS): Blaze Plan chahiye, Billing Card lagana padega
- Phone OTP Price India: $0.01 - $0.07 per SMS (Source ke hisab se alag hai, Official Firebase Pricing Page par check karo, rate badalta rehta hai)
- First 10 SMS / Day FREE, uske baad har SMS ka paisa lagega

### Example - 1 School, 500 Students
- Agar har Parent hafte me 1 baar login kare -> 500 Parents x 4 = 2000 OTP / Month
- Cost: 2000 x $0.01 = $20 / Month (sasta wala rate) ya 2000 x $0.07 = $140 / Month (mehenga wala rate)
- 10 Schools -> $200 - $1400 / Month - Bahut zyada ho jayega agar har baar OTP manga

### Cost Bachane Ka Tarika - MUST FOLLOW
1. **Session Lambi Rakho:** Login ke baad Session 30 din ka rakho, har baar OTP mat mango
2. **Remember Device:** Ek baar OTP verify ho gaya toh us Device par dobara OTP mat mango, sirf Google / PIN se kholo
3. **OTP Sirf Pehli Baar + Naya Device:** Pehli baar + Naya Phone + Logout ke baad hi OTP mango
4. **Budget Alert:** Firebase Console me $10 ka Budget Alert lagao, Bill badhe toh pata chale

### FCM
- **FREE, Unlimited** - Koi per-message charge nahi, Spark + Blaze dono me FREE
- Quota: 600,000 messages / minute per project - School CRM ke liye kaafi hai

---

## 3. INDIA ME SMS DELIVERY - 1 Catch

- Firebase Google ke apne Sender se SMS bhejta hai, tumhe DLT Registration nahi karna padega
- Lekin India me kuch Carriers (BSNL, Vi) par delivery slow ho sakti hai - 30-60 sec delay, kabhi-kabhi fail bhi ho sakta hai
- Isliye **WhatsApp OTP Fallback** rakho:
  - Firebase SMS OTP fail ho ya 60 sec me na aaye -> "Send OTP on WhatsApp" Button dikhao
  - WhatsApp OTP ka kaam 703 me pehle se hai (Log + DB Save), usko Fallback ke liye rakho, Delete mat karo

---

## 4. FLOW - Kaise Kaam Karega

### Phone OTP Login Flow
```
Parent Mobile Dalega -> Firebase SDK signInWithPhoneNumber + reCAPTCHA
  -> Firebase SMS bhejega (Google Sender se)
  -> Parent OTP Dalega -> Firebase Verify karega
  -> Firebase ID Token milega (1 hour valid)
  -> Frontend POST /api/auth/firebase-verify { idToken }
  -> Backend Firebase Admin SDK verifyIdToken() karega
  -> MongoDB me User dhoondhega by mobile, nahi mila toh naya User banayega (Role Parent)
  -> Backend check karega: onboardingComplete, role, assigned classes, extraRoles
  -> Backend apna App JWT / Session dega (30 days)
  -> Frontend /dashboard / /teacher-dashboard / /parent-dashboard par jayega
```

### Google Login Flow
```
Continue with Google -> Firebase signInWithPopup (Google)
  -> Firebase ID Token milega
  -> POST /api/auth/firebase-verify { idToken }
  -> Backend verify + MongoDB User find/create by email + googleId
  -> Pehli baar hai toh Mobile Number mango (703-704 ka rule same rahega)
  -> App JWT dega -> Dashboard
```

### FCM Flow
```
PWA Install / App Open -> Firebase Messaging getToken()
  -> POST /api/notifications/fcm-token { fcmToken }
  -> MongoDB User.fcmTokens me save hoga (1 User ke 2 Device ho sakte hain, Array me rakho)
  -> Jab Notification bane (Fees / Absent / Homework) -> Backend Admin SDK send() karega
  -> Agar FCM fail ho ya Token na ho -> WhatsApp Fallback bhejo (705 ka rule)
  -> Notification History me Channel = FCM / WhatsApp likha jayega
```

---

## 5. SETUP - Firebase Console Me Kya Karna Hai

### Step 1 - Firebase Project Banao
- console.firebase.google.com -> Add Project -> Name: school-crm-prod -> Blaze Plan me upgrade karo (Phone OTP ke liye chahiye) -> Billing Card add karo -> $10 Budget Alert lagao

### Step 2 - Auth Enable Karo
- Build -> Authentication -> Sign-in method -> Phone: Enable, Google: Enable (Web Client ID copy karo), Email/Password: Disable (MVP me nahi chahiye)

### Step 3 - Web App Add Karo
- Project Overview -> Add App -> Web -> Nickname: school-crm-web -> Firebase Config copy karo (apiKey, authDomain, projectId, messagingSenderId, appId, vapidKey)
- Authorized Domains me apna domain add karo: localhost (test), dukandost.com / schoolcrm.com (prod)

### Step 4 - FCM Enable Karo
- Build -> Cloud Messaging -> Web Push Certificate -> Generate Key Pair -> VAPID Key copy karo
- Cloud Messaging API (V1) Enable karo, Legacy API mat use karo

### Step 5 - Service Account Banao (Backend Ke Liye)
- Project Settings -> Service Accounts -> Generate New Private Key -> JSON download karo
- Isko kabhi GitHub par mat dalo, .env me ya Secret Manager me rakho, .gitignore me daalo

---

## 6. ENV - Kya-Kya Chahiye

### Frontend - client/.env
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_VAPID_KEY=...
```

### Backend - server/.env
```
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_DATABASE_URL=
```

### Guardrails
1. Private Key ko kabhi GitHub par mat dalo, .gitignore me daalo
2. Firebase Config (apiKey) Frontend me dikh sakta hai, wo Secret nahi hai, lekin Private Key Backend ka Secret hai
3. OTP ko kabhi MongoDB me mat rakho, Firebase hi verify karega
4. Firestore me School Data mat rakho, MongoDB hi Source of Truth hai
5. FCM Token ko kabhi Log me mat print karo, sirf DB me save karo

---

## 7. PATCH - 701-705 DONE Hai, Ab Kya Change Hoga

### 703 OTP Login - Replace Nahi, Upgrade Hoga
- Old: WhatsApp OTP + OTP Model + otpHash + expiry + attempts - Backend me sab kuch khud karna padta tha
- New: Firebase Phone OTP Primary, WhatsApp OTP Fallback (60 sec me SMS na aaye toh)
- OTP Model ko Delete mat karo, Fallback ke liye rakho, lekin Primary Firebase hoga

### 704 Google Login - Replace Hoga
- Old: Google OAuth khud handle karna padta tha
- New: Firebase Google Provider se hoga, Backend sirf verifyIdToken karega
- Session: Firebase ID Token (1h) + App JWT (30 days) - Dono ka concept samajhna zaroori hai

### 705 Notification - Extend Hoga
- Old: In-App + WhatsApp + FCM Token Save Only (Push nahi bhejte the)
- New: FCM Push Actually Bhejenge - Admin SDK send() se, WhatsApp Fallback ke saath
- FCM Token Array me save hoga, 1 User ke 2 Device ho sakte hain

### Skill Files Me Add Karo
- skill-auth-onboarding/SKILL.md me Rule 13 add karo: Firebase Auth Primary, WhatsApp OTP Fallback, OTP MongoDB me mat rakho
- skill-notification/SKILL.md me Rule 9 add karo: FCM Primary for PWA, WhatsApp Fallback for Non-PWA

---

## 8. EVAL - New Tests Jo Pass Hone Chahiye (709)

- Firebase Phone OTP se Login ho -> Success, MongoDB me User bane, App Access + Refresh Token mile
- Firebase Google se Login ho -> Success, Pehli baar Mobile mango
- Galat / Expired Firebase Token se Backend Verify fail ho -> 401, Dashboard mat khule
- Silent Refresh ho -> Access Token expire par POST /api/auth/refresh se naya Token mile, Bina OTP ke
- 30 din baad Refresh Token expire ho -> OTP mango, Mobile pre-filled
- Naye Device par OTP mandatory ho, Purana Refresh Token kaam na kare
- Logout par Refresh Token delete ho, Agli baar OTP mandatory ho
- FCM Token save ho -> DB me User.fcmTokens me aaye
- FCM Push bhejo -> Device par Push aaye, History me Channel FCM likha jaye
- FCM fail ho toh WhatsApp Fallback bhejo -> History me Channel WhatsApp likha jaye
- 30 din tak Session chale, har baar OTP na mango
- Private Key GitHub par nahi hai, .gitignore me hai
