const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const {
  createLead,
  listLeads,
  updateLeadStatus,
  createSchool,
  listSchools,
} = require('./lead-school-controller');

const router = express.Router();
const adminRoles = ['superadmin', 'admin'];

// Public lead capture from Landing / Book Demo
router.post('/leads', createLead);

// Super Admin routes
router.get('/admin/leads', authCheck, roleCheck(adminRoles), listLeads);
router.patch('/admin/leads/:id/status', authCheck, roleCheck(adminRoles), updateLeadStatus);
router.post('/admin/schools', authCheck, roleCheck(adminRoles), createSchool);
router.get('/admin/schools', authCheck, roleCheck(adminRoles), listSchools);

module.exports = router;
