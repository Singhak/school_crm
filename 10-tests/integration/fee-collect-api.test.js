const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createFeePaymentRouter } = require('../../server/features/fees/fee-payment-routes');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function createInMemoryStoreModel(store) {
  return {
    async create(doc) {
      if (doc.receiptNo && store.some((item) => item.receiptNo === doc.receiptNo)) {
        const err = new Error('Duplicate receiptNo');
        err.code = 11000;
        throw err;
      }
      const saved = {
        _id: String(store.length + 1),
        ...doc,
        created_at: new Date(),
        updated_at: new Date(),
      };
      store.push(saved);
      return saved;
    },
    async findById(id) {
      return store.find((item) => String(item._id) === String(id)) || null;
    },
    async findOne(query = {}) {
      return (
        store.find((item) =>
          Object.entries(query).every(([k, v]) => String(item[k]) === String(v))
        ) || null
      );
    },
    find(filter = {}) {
      let results = store.slice();
      for (const [key, val] of Object.entries(filter)) {
        if (val instanceof RegExp) {
          results = results.filter((item) => val.test(String(item[key] || '')));
        } else {
          results = results.filter((item) => String(item[key]) === String(val));
        }
      }
      return {
        async sort() {
          return results.slice().reverse();
        },
      };
    },
  };
}

function createTestServer() {
  const students = [
    {
      _id: 'stu-1',
      admission_no: 'ADM-2026-001',
      student_name: 'Aarav Sharma',
      class_name: 'Class 1',
      section: 'A',
      parent_name: 'Rajesh Sharma',
      mobile: '9876543210',
    },
  ];
  const structures = [
    {
      _id: 'fs-1',
      className: 'Class 1',
      academicYear: '2026-27',
      totalAmount: 8800,
      isActive: true,
      feeItems: [
        { name: 'Tuition', amount: 2000, type: 'monthly' },
        { name: 'Admission', amount: 5000, type: 'one-time' },
        { name: 'Exam', amount: 1000, type: 'annual' },
        { name: 'Transport', amount: 800, type: 'monthly' },
      ],
    },
  ];
  const payments = [];

  const app = express();
  app.use(express.json());
  app.use(
    '/api',
    createFeePaymentRouter({
      FeePaymentModel: createInMemoryStoreModel(payments),
      FeeStructureModel: createInMemoryStoreModel(structures),
      StudentModel: createInMemoryStoreModel(students),
    })
  );
  return app;
}

async function requestJson(baseUrl, path, { method = 'GET', token = '', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Fee Collect API - fee summary, collect, receipt generation, due check, and payment history', async () => {
  const app = createTestServer();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const accountantToken = jwt.sign(
    { id: 'u1', role: 'accountant', name: 'Ramesh Accountant' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
  const parentToken = jwt.sign({ id: 'u2', role: 'parent' }, JWT_SECRET, { expiresIn: '1h' });

  try {
    // 401 without token
    const noAuth = await requestJson(baseUrl, '/api/students/stu-1/fees');
    assert.equal(noAuth.status, 401);

    // 403 for parent role
    const forbidden = await requestJson(baseUrl, '/api/students/stu-1/fees', {
      token: parentToken,
    });
    assert.equal(forbidden.status, 403);

    // Initial student fee detail
    const initialFees = await requestJson(baseUrl, '/api/students/stu-1/fees', {
      token: accountantToken,
    });
    assert.equal(initialFees.status, 200);
    assert.equal(initialFees.data.data.totalFee, 8800);
    assert.equal(initialFees.data.data.paidAmount, 0);
    assert.equal(initialFees.data.data.dueAmount, 8800);

    // Collect amount > due fails with 400
    const overPay = await requestJson(baseUrl, '/api/fees/collect', {
      method: 'POST',
      token: accountantToken,
      body: {
        studentId: 'stu-1',
        amountPaid: 9000,
        paymentMode: 'Cash',
      },
    });
    assert.equal(overPay.status, 400);
    assert.equal(overPay.data.error.message, 'Amount paid cannot exceed the due amount.');

    // First valid collection: 5000 via UPI
    const collect1 = await requestJson(baseUrl, '/api/fees/collect', {
      method: 'POST',
      token: accountantToken,
      body: {
        studentId: 'stu-1',
        amountPaid: 5000,
        paymentMode: 'UPI',
        remark: 'First installment',
        paymentDate: '2026-12-10T10:00:00.000Z',
      },
    });
    assert.equal(collect1.status, 201);
    assert.equal(collect1.data.success, true);
    assert.equal(collect1.data.data.receipt.receiptNo, 'REC-2026-0001');
    assert.equal(collect1.data.data.receipt.amountPaid, 5000);
    assert.equal(collect1.data.data.paidAmount, 5000);
    assert.equal(collect1.data.data.dueAmount, 3800);

    // Second valid collection: 3800 via Cash -> REC-2026-0002
    const collect2 = await requestJson(baseUrl, '/api/fees/collect', {
      method: 'POST',
      token: accountantToken,
      body: {
        studentId: 'stu-1',
        amountPaid: 3800,
        paymentMode: 'Cash',
        paymentDate: '2026-12-10T11:00:00.000Z',
      },
    });
    assert.equal(collect2.status, 201);
    assert.equal(collect2.data.data.receipt.receiptNo, 'REC-2026-0002');
    assert.equal(collect2.data.data.dueAmount, 0);

    // Collecting again when due is 0 fails
    const afterFull = await requestJson(baseUrl, '/api/fees/collect', {
      method: 'POST',
      token: accountantToken,
      body: {
        studentId: 'stu-1',
        amountPaid: 100,
        paymentMode: 'Card',
      },
    });
    assert.equal(afterFull.status, 400);
    assert.equal(afterFull.data.error.message, 'Amount paid cannot exceed the due amount.');

    // Get receipt by ID
    const payment1Id = collect1.data.data.payment._id;
    const receiptRes = await requestJson(baseUrl, `/api/fees/receipt/${payment1Id}`, {
      token: accountantToken,
    });
    assert.equal(receiptRes.status, 200);
    assert.equal(receiptRes.data.data.receiptNo, 'REC-2026-0001');
    assert.equal(receiptRes.data.data.student.student_name, 'Aarav Sharma');

    // Payment history for student
    const historyRes = await requestJson(baseUrl, '/api/fees/payments?studentId=stu-1', {
      token: accountantToken,
    });
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.data.data.length, 2);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
