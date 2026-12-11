# Golden Tests - STORY-708 - Multi-Role - 1 Aadmi, 2 Roles
## Epic 07 Add-on - 701-705 DONE Hai

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Principal - Suresh (Primary Principal), Teacher - Anil

## Test 1 - Owner Can Give Extra Role
Steps: Owner login karo -> Principal Suresh ke User Detail me Extra Role Accountant add karo
Expected: Success, extraRoles me Accountant aaye, /auth/me me role + extraRoles dono aaye

## Test 2 - Principal + Accountant Can Do Both Works
Steps: Principal Suresh login karo (Extra Role Accountant ke saath) -> Principal Dashboard + Fees Collect dono kholo
Expected: Dono khule, Fees Collect bhi ho, Leave Approve bhi ho

## Test 3 - Extra Role Remove Works, Data Not Deleted
Steps: Owner ne Principal Suresh ka Extra Role Accountant hataya
Expected: Fees Collect Page gayab ho jaye, Principal Dashboard rahe, Pehle ki Fees Data delete nahi hona chahiye

## Test 4 - Teacher Cannot Give Himself Extra Role
Steps: Teacher Anil ne khud ko Extra Role Accountant dene ki koshish ki
Expected: 403, extraRoles me change nahi hona chahiye

## Test 5 - 1 Login Only, No 2 Logins
Steps: Principal Suresh ka 1 Login check karo
Expected: 1 Login me hi dono Roles ka access mile, 2 Login nahi banne chahiye

## Test 6 - UI Premium + English Only
Expected: Sidebar me dono Roles ke Menu dikhe, Sab text Standard English me

## Pass Criteria
Test 1, 2, 3, 4, 5 Pass hone chahiye - Critical.
