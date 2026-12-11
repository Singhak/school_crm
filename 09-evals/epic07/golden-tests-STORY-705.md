# Golden Tests - STORY-705 - Notification System
## Epic 07 - Auth + Onboarding + Notification

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Student A, Fees Reminder, WhatsApp Template Approved

## Test 1 - In-App Notification Shows + Bell Badge
Steps: Student A ke liye Notification bhejo -> Topbar me Bell dekho
Expected: Bell par Red badge 1 dikhe, Dropdown me Notification dikhe

## Test 2 - Mark As Read Works
Steps: Notification ko Mark as Read karo
Expected: Badge kam ho, Status Read ho jaye

## Test 3 - WhatsApp Notification Creates DB Entry
Steps: Fees Reminder WhatsApp se bhejo
Expected: Success Toast "Notification sent successfully.", DB me Entry bane, Channel WhatsApp, Status Sent

## Test 4 - Duplicate Notification Blocked
Steps: Same Type + Same Student + Same Day dobara bhejo
Expected: Error "Notification has already been sent.", DB me doosri Entry nahi banni chahiye

## Test 5 - Bulk Max 50
Steps: Bulk Notify dabao
Expected: Max 50 Notify jayein

## Test 6 - FCM Token Save Works, Push Mat Bhejo MVP Me
Steps: PWA install wale User ka FCM Token bhejo
Expected: Token DB me save ho, Push MVP me mat bhejo

## Test 7 - UI Premium + English Only
Expected: Bell icon Topbar me, History List, Sab text Standard English me

## Test 8 - No Big Red Banner
Steps: Page Reload karo
Expected: Bada red banner nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4 Pass hone chahiye - Critical.
