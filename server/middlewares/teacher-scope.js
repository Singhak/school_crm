const mongoose = require('mongoose');
const { TeacherAssign } = require('../features/teachers/teacher-assign-model');
const { Teacher } = require('../features/teachers/teacher-model');

function isTeacherRole(req) {
  return String((req.user && req.user.role) || '').trim().toLowerCase() === 'teacher';
}

function normalizeClassKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeSubjectKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

async function resolveTeacherIds(req, { TeacherModel = Teacher } = {}) {
  const user = (req && req.user) || {};
  const candidates = [];

  for (const rawId of [user.teacherId, user.id, user.userId]) {
    if (rawId && mongoose.Types.ObjectId.isValid(String(rawId))) {
      const str = String(rawId);
      if (!candidates.includes(str)) candidates.push(str);
    }
  }

  if (user.mobile && TeacherModel) {
    const teacherDoc = await TeacherModel.findOne({ mobile: String(user.mobile).trim() })
      .select('_id')
      .lean();
    if (teacherDoc && teacherDoc._id) {
      const str = String(teacherDoc._id);
      if (!candidates.includes(str)) candidates.push(str);
    }
  }

  return candidates;
}

async function getTeacherAssignments(
  req,
  { TeacherAssignModel = TeacherAssign, TeacherModel = Teacher } = {}
) {
  const teacherIds = await resolveTeacherIds(req, { TeacherModel });
  if (teacherIds.length === 0) {
    return { teacherIds: [], assignments: [], assignedClasses: [] };
  }

  const assignments = await TeacherAssignModel.find({
    teacherId: { $in: teacherIds },
  }).lean();

  const seen = new Set();
  const assignedClasses = [];
  for (const item of assignments) {
    const raw = String(item.className || '').trim();
    const key = normalizeClassKey(raw);
    if (raw && !seen.has(key)) {
      seen.add(key);
      assignedClasses.push(raw);
    }
  }

  return { teacherIds, assignments, assignedClasses };
}

function doesClassMatch(assignedClassName, targetClassName, targetSection = '') {
  const aKey = normalizeClassKey(assignedClassName);
  const tKey = normalizeClassKey(targetClassName);
  if (!aKey || !tKey) return false;
  if (aKey === tKey) return true;

  if (targetSection) {
    const sec = normalizeClassKey(targetSection);
    const combinedDash = `${tKey}-${sec}`;
    const combinedSpace = `${tKey} ${sec}`;
    if (aKey === combinedDash || aKey === combinedSpace) return true;
  } else if (aKey.startsWith(`${tKey}-`) || aKey.startsWith(`${tKey} `)) {
    return true;
  }

  return false;
}

function isClassAssigned(assignments, targetClassName, targetSection = '') {
  if (!Array.isArray(assignments) || assignments.length === 0) return false;
  return assignments.some((a) => doesClassMatch(a.className, targetClassName, targetSection));
}

function isSubjectAssigned(assignments, targetClassName, targetSubject) {
  if (!Array.isArray(assignments) || assignments.length === 0) return false;
  const subKey = normalizeSubjectKey(targetSubject);
  if (!subKey) return false;
  return assignments.some(
    (a) =>
      doesClassMatch(a.className, targetClassName) &&
      normalizeSubjectKey(a.subject) === subKey
  );
}

function sendScopeForbidden(res, message) {
  return res.status(403).json({
    success: false,
    message,
    error: {
      code: 'FORBIDDEN_CLASS_SCOPE',
      message,
    },
  });
}

module.exports = {
  isTeacherRole,
  normalizeClassKey,
  normalizeSubjectKey,
  resolveTeacherIds,
  getTeacherAssignments,
  doesClassMatch,
  isClassAssigned,
  isSubjectAssigned,
  sendScopeForbidden,
};
