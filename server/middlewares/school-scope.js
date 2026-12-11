const mongoose = require('mongoose');

function getSchoolId(req) {
  const raw = req && req.user && req.user.schoolId ? String(req.user.schoolId).trim() : '';
  if (!raw || !mongoose.Types.ObjectId.isValid(raw)) return null;
  return new mongoose.Types.ObjectId(raw);
}

/**
 * Scope a Mongoose query filter to the authenticated user's schoolId when present,
 * while remaining compatible with legacy/test documents that do not have schoolId set.
 */
function applySchoolFilter(filter = {}, req) {
  const schoolId = getSchoolId(req);
  if (!schoolId) return filter;

  const scopeClause = {
    $or: [{ schoolId }, { schoolId: null }, { schoolId: { $exists: false } }],
  };

  if (filter.$and) {
    return { ...filter, $and: [...filter.$and, scopeClause] };
  }
  if (filter.$or) {
    const existingOr = filter.$or;
    const rest = { ...filter };
    delete rest.$or;
    return { ...rest, $and: [{ $or: existingOr }, scopeClause] };
  }
  return { ...filter, ...scopeClause };
}

function withSchoolId(payload = {}, req) {
  const schoolId = getSchoolId(req);
  if (!schoolId) return payload;
  return { ...payload, schoolId };
}

module.exports = { getSchoolId, applySchoolFilter, withSchoolId };
