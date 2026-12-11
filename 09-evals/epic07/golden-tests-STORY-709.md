# Golden Tests - STORY-709 - Firebase Auth + FCM
## Epic 07 Add-on - 701-705 DONE Hai, 706-708 Ke Baad

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Firebase Project: school-crm-prod (Test Project alag rakho, Prod alag)
- Test Data: Mobile 9876543210, Google test@gmail.com

## Test 1 - Firebase Phone OTP Login Works
Steps: Mobile 9876543210 dalo -> Firebase SMS aaye -> OTP dalo -> Verify
Expected: Success, MongoDB me User bane (firebaseUid save ho), App Access Token (1h) + App Refresh Token (30 days) mile, Redirect Dashboard ho

## Test 2 - Firebase Google Login Works
Steps: Continue with Google dabao -> Google Auth -> Allow
Expected: Success, MongoDB me User bane (googleId + firebaseUid save ho), Pehli baar Mobile mango

## Test 3 - Wrong / Expired Firebase Token Blocked
Steps: Galat / Expired idToken se POST /api/auth/firebase-verify karo
Expected: 401, Dashboard mat khule, DB me User nahi banna chahiye

## Test 4 - Session 30 Days, Har Baar OTP Nahi Mango - Silent Refresh
Steps: Login karo -> Access Token expire hone do (1h) -> Frontend POST /api/auth/refresh { refreshToken } kare
Expected: Naya Access Token mile, Bina OTP ke, Bina Login / Logout ke, Dashboard chalta rahe, User ko pata bhi na chale

## Test 4A - Refresh Token 30 Days Expire Hone Par OTP Mango
Steps: Refresh Token expire kar do (30 din baad ka case) -> App kholo
Expected: "Session expired. Please verify OTP" dikhe, Mobile pre-filled dikhe, OTP dalne par naya Refresh Token mile

## Test 4B - New Device Par OTP Mandatory
Steps: Naye Browser / Naya Phone me App kholo, Refresh Token nahi hai
Expected: OTP mango, Bina OTP ke Dashboard mat khule, Purane Device ka Refresh Token naye Device par kaam na kare

## Test 4C - Logout Par Refresh Token Delete
Steps: Logout dabao -> Agli baar App kholo
Expected: OTP mango, Silent Refresh na ho, Backend me Refresh Token revoke ho

## Test 5 - WhatsApp OTP Fallback Works
Steps: Firebase SMS 60 sec me na aaye (Test me Firebase ko block karke dekho) -> "Send OTP on WhatsApp" dabao -> WhatsApp OTP dalo
Expected: Login ho jaye, Fallback kaam kare

## Test 6 - FCM Token Save Works
Steps: PWA Open karo -> FCM Token bane -> POST /api/notifications/fcm-token karo
Expected: MongoDB User.fcmTokens Array me Token aaye, 2 Device ke 2 Token aaye toh dono save ho

## Test 7 - FCM Push Send Works
Steps: Fees Reminder bhejo -> Backend Admin SDK send() kare
Expected: Device par Push aaye, History me Channel FCM, Status Sent likha jaye

## Test 8 - FCM Fail -> WhatsApp Fallback
Steps: FCM Token invalid karke Notification bhejo
Expected: WhatsApp bheja jaye, History me Channel WhatsApp likha jaye

## Test 9 - Private Key Not In GitHub
Steps: git ls-files | grep -i firebase check karo
Expected: Private Key JSON GitHub me nahi hona chahiye, .gitignore me hona chahiye

## Test 10 - Firestore Me School Data Nahi Hai
Steps: Firebase Console -> Firestore check karo
Expected: Student / Fees / Attendance Firestore me nahi hone chahiye, MongoDB me hi hone chahiye

## Test 11 - UI Premium + English Only
Expected: Login Page me Firebase OTP + Google Button, Sab text Standard English me, Bada red banner nahi

## Pass Criteria
Test 1, 2, 3, 6, 7, 9, 10 Pass hone chahiye - Critical.
