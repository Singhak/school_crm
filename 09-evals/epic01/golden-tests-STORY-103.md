# Golden Tests - STORY-103 Admission Convert

## Test 1: Auto Fill
Steps: Enquiry se Convert dabao.
Expected: Naam, DOB, Mobile auto bhara ho, dobara type na karna pade.
Result: Pass / Fail

## Test 2: Admission No
Steps: 2 Admission karo.
Expected: ADM-2026-001, ADM-2026-002 - duplicate na ho.
Result: Pass / Fail

## Test 3: Lost Se Convert
Steps: Lost wali Enquiry se Convert dabao.
Expected: Error aaye - Lost enquiry se Admission nahi hoga.
Result: Pass / Fail

## Test 4: Status Change
Steps: Admission karo.
Expected: Enquiry ka status Admitted dikhe, dobara Convert na ho.
Result: Pass / Fail
