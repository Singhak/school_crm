const test = require('node:test');
const assert = require('node:assert/strict');

const { validateAdmissionInput } = require('../../server/features/admission/admission-validator');
const { generateAdmissionNo } = require('../../server/features/admission/admission-controller');

test('validateAdmissionInput passes with enquiry auto-fill and section', () => {
  const enquiry = {
    student_name: 'Aarav Sharma',
    parent_name: 'Rajesh Sharma',
    mobile: '9876543210',
    class_seeking: 'Class 1',
    gender: 'Male',
    dob: '2020-05-10',
    address: 'Sector 12, Noida',
  };

  const result = validateAdmissionInput(
    {
      section: 'A',
      roll_no: '12',
      admission_date: '2026-04-01',
      fee_plan: 'Quarterly',
    },
    enquiry
  );

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.equal(result.sanitized.student_name, 'Aarav Sharma');
  assert.equal(result.sanitized.mobile, '9876543210');
  assert.equal(result.sanitized.class_name, 'Class 1');
  assert.equal(result.sanitized.section, 'A');
  assert.equal(result.sanitized.fee_plan, 'Quarterly');
});

test('validateAdmissionInput fails when section is missing', () => {
  const enquiry = {
    student_name: 'Aarav Sharma',
    parent_name: 'Rajesh Sharma',
    mobile: '9876543210',
    class_seeking: 'Class 1',
  };

  const result = validateAdmissionInput({ roll_no: '12' }, enquiry);
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Section is required.'));
});

test('validateAdmissionInput fails when mobile override is not 10 digits', () => {
  const enquiry = {
    student_name: 'Aarav Sharma',
    parent_name: 'Rajesh Sharma',
    mobile: '9876543210',
    class_seeking: 'Class 1',
  };

  const result = validateAdmissionInput({ section: 'A', mobile: '12345' }, enquiry);
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Mobile number must be 10 digits.'));
});

test('generateAdmissionNo generates sequential ADM-YYYY-NNN numbers', async () => {
  const store = [];
  const mockAdmissionModel = {
    find() {
      return {
        async sort() {
          return store;
        },
      };
    },
  };

  const first = await generateAdmissionNo(mockAdmissionModel, '2026-04-01');
  assert.equal(first, 'ADM-2026-001');

  store.push({ admission_no: first });
  const second = await generateAdmissionNo(mockAdmissionModel, '2026-04-02');
  assert.equal(second, 'ADM-2026-002');
});
