const { formatDateYMD } = require('./attendance-validator');

function getRecordTimestamp(rec) {
  const raw = rec.correctedAt || rec.created_at || rec.markedAt || 0;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function resolveEffectiveAttendance(records = []) {
  const byKey = new Map();

  for (const rec of records) {
    const dateKey = rec.date instanceof Date
      ? formatDateYMD(rec.date)
      : formatDateYMD(new Date(rec.date));
    const key = `${String(rec.studentId)}|${dateKey}`;
    const list = byKey.get(key) || [];
    list.push(rec);
    byKey.set(key, list);
  }

  const effective = [];
  for (const list of byKey.values()) {
    if (list.length === 1) {
      effective.push(list[0]);
      continue;
    }

    const sorted = list.slice().sort((a, b) => {
      const aType = a.type === 'correction' ? 1 : 0;
      const bType = b.type === 'correction' ? 1 : 0;
      if (aType !== bType) return aType - bType;
      return getRecordTimestamp(a) - getRecordTimestamp(b);
    });
    effective.push(sorted[sorted.length - 1]);
  }

  return effective;
}

module.exports = {
  getRecordTimestamp,
  resolveEffectiveAttendance,
};
