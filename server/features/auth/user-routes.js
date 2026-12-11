const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const {
  listUsers,
  getUserById,
  assignExtraRoles,
  removeExtraRole,
} = require('./user-controller');

const router = express.Router();
const managerRoles = ['owner', 'principal', 'admin'];

router.get('/', authCheck, roleCheck(managerRoles), listUsers);
router.get('/:id', authCheck, roleCheck(managerRoles), getUserById);
router.post('/:id/extra-roles', authCheck, roleCheck(managerRoles), assignExtraRoles);
router.delete('/:id/extra-roles/:role', authCheck, roleCheck(managerRoles), removeExtraRole);

module.exports = router;
