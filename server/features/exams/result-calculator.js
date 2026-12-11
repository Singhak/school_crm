function roundPercentage(value) {
  return Math.round(value * 100) / 100;
}

function calculateGrade(percentage) {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'Fail';
}

function sortMarksByExamSubjects(marksList, examSubjects = []) {
  const orderMap = new Map();
  examSubjects.forEach((item, index) => {
    if (item && item.subject) {
      orderMap.set(String(item.subject).toLowerCase(), index);
    }
  });

  return [...marksList].sort((a, b) => {
    const idxA = orderMap.has(String(a.subject).toLowerCase())
      ? orderMap.get(String(a.subject).toLowerCase())
      : Number.MAX_SAFE_INTEGER;
    const idxB = orderMap.has(String(b.subject).toLowerCase())
      ? orderMap.get(String(b.subject).toLowerCase())
      : Number.MAX_SAFE_INTEGER;
    if (idxA !== idxB) return idxA - idxB;
    return String(a.subject).localeCompare(String(b.subject));
  });
}

function calculateStudentResult(exam, studentMarks, studentDoc = null) {
  const orderedMarks = sortMarksByExamSubjects(studentMarks, exam.subjects || []);

  let totalObtained = 0;
  let totalMarks = 0;
  let allSubjectsPassed = orderedMarks.length > 0;

  const subjects = orderedMarks.map((mark) => {
    const isAbsent = Boolean(mark.isAbsent || Number(mark.marksObtained) === -1);
    const obtained = isAbsent ? 0 : Number(mark.marksObtained || 0);
    const subjectTotal = Number(mark.totalMarks || 0);
    const subjectPct = subjectTotal > 0 ? roundPercentage((obtained / subjectTotal) * 100) : 0;
    const passed = !isAbsent && subjectPct >= 40;

    if (!passed) {
      allSubjectsPassed = false;
    }

    totalObtained += obtained;
    totalMarks += subjectTotal;

    return {
      subject: mark.subject,
      totalMarks: subjectTotal,
      marksObtained: isAbsent ? 0 : obtained,
      rawMarksObtained: Number(mark.marksObtained),
      isAbsent,
      percentage: subjectPct,
      grade: passed ? calculateGrade(subjectPct) : 'Fail',
      result: passed ? 'Pass' : 'Fail',
    };
  });

  const percentage = totalMarks > 0 ? roundPercentage((totalObtained / totalMarks) * 100) : 0;
  const result = allSubjectsPassed ? 'Pass' : 'Fail';
  const grade = result === 'Pass' ? calculateGrade(percentage) : 'Fail';

  const studentId = String(
    (studentDoc && studentDoc._id) || (orderedMarks[0] && orderedMarks[0].studentId) || ''
  );

  return {
    studentId,
    studentName: (studentDoc && studentDoc.student_name) || 'Student',
    admissionNo: (studentDoc && studentDoc.admission_no) || '',
    className: (studentDoc && studentDoc.class_name) || exam.className || '',
    section: (studentDoc && studentDoc.section) || '',
    rollNo: (studentDoc && studentDoc.roll_no) || '',
    parentName: (studentDoc && studentDoc.parent_name) || '',
    mobile: (studentDoc && studentDoc.mobile) || '',
    subjects,
    totalObtained,
    totalMarks,
    percentage,
    grade,
    result,
    rank: null,
  };
}

function getMarkTimestamp(mark) {
  const dt = mark.correctedAt || mark.enteredAt || mark.created_at || 0;
  const time = new Date(dt).getTime();
  return Number.isFinite(time) ? time : 0;
}

function resolveEffectiveMarks(allMarks = []) {
  const latestByKey = new Map();

  for (const mark of allMarks) {
    if (!mark) continue;
    const sid = String(mark.studentId || '');
    const subj = String(mark.subject || '').trim().toLowerCase();
    const key = `${sid}::${subj}`;
    const existing = latestByKey.get(key);

    if (!existing) {
      latestByKey.set(key, mark);
      continue;
    }

    const markTime = getMarkTimestamp(mark);
    const existingTime = getMarkTimestamp(existing);
    const markIsCorrection = mark.type === 'correction';
    const existingIsCorrection = existing.type === 'correction';

    if (
      markTime > existingTime ||
      (markTime === existingTime && markIsCorrection && !existingIsCorrection)
    ) {
      latestByKey.set(key, mark);
    }
  }

  return Array.from(latestByKey.values());
}

function calculateClassResults(exam, allMarks, studentsById = new Map()) {
  const effectiveMarks = resolveEffectiveMarks(allMarks);
  const marksByStudent = new Map();

  for (const mark of effectiveMarks) {
    const sid = String(mark.studentId);
    if (!marksByStudent.has(sid)) {
      marksByStudent.set(sid, []);
    }
    marksByStudent.get(sid).push(mark);
  }

  const results = [];
  for (const [sid, marksList] of marksByStudent.entries()) {
    const studentDoc = studentsById.get(sid) || null;
    results.push(calculateStudentResult(exam, marksList, studentDoc));
  }

  results.sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    if (b.totalObtained !== a.totalObtained) return b.totalObtained - a.totalObtained;
    return String(a.studentName).localeCompare(String(b.studentName));
  });

  let currentRank = 1;
  for (let i = 0; i < results.length; i += 1) {
    if (i > 0 && results[i].percentage < results[i - 1].percentage) {
      currentRank = i + 1;
    }
    results[i].rank = currentRank;
  }

  const totalStudents = results.length;
  const passCount = results.filter((r) => r.result === 'Pass').length;
  const failCount = results.filter((r) => r.result === 'Fail').length;
  const avgPercentage =
    totalStudents > 0
      ? roundPercentage(results.reduce((sum, r) => sum + r.percentage, 0) / totalStudents)
      : 0;

  return {
    results,
    stats: {
      totalStudents,
      passCount,
      failCount,
      avgPercentage,
    },
  };
}

function calculateExamAnalysis(exam, allMarks, studentsById = new Map()) {
  const effectiveMarks = resolveEffectiveMarks(allMarks);
  const { results, stats } = calculateClassResults(exam, effectiveMarks, studentsById);

  const topStudents = results.slice(0, 5).map((r) => ({
    studentId: r.studentId,
    studentName: r.studentName,
    admissionNo: r.admissionNo,
    className: r.className,
    totalObtained: r.totalObtained,
    totalMarks: r.totalMarks,
    percentage: r.percentage,
    grade: r.grade,
    result: r.result,
    rank: r.rank,
  }));

  const subjectBuckets = new Map();
  (exam.subjects || []).forEach((item) => {
    if (item && item.subject) {
      const name = String(item.subject).trim();
      subjectBuckets.set(name.toLowerCase(), {
        subject: name,
        totalMarks: Number(item.totalMarks || 0),
        entries: [],
      });
    }
  });

  for (const mark of effectiveMarks) {
    const name = String(mark.subject || '').trim();
    const key = name.toLowerCase();
    if (!subjectBuckets.has(key)) {
      subjectBuckets.set(key, {
        subject: name,
        totalMarks: Number(mark.totalMarks || 0),
        entries: [],
      });
    }
    subjectBuckets.get(key).entries.push(mark);
  }

  const subjectAnalysis = [];
  for (const bucket of subjectBuckets.values()) {
    const studentCount = bucket.entries.length;
    let sumObtained = 0;
    let sumPct = 0;
    let passCount = 0;

    for (const mark of bucket.entries) {
      const isAbsent = Boolean(mark.isAbsent || Number(mark.marksObtained) === -1);
      const obtained = isAbsent ? 0 : Number(mark.marksObtained || 0);
      const total = Number(mark.totalMarks || bucket.totalMarks || 0);
      const pct = total > 0 ? (obtained / total) * 100 : 0;

      sumObtained += obtained;
      sumPct += pct;
      if (!isAbsent && roundPercentage(pct) >= 40) {
        passCount += 1;
      }
    }

    const failCount = studentCount - passCount;
    const avgMarks = studentCount > 0 ? roundPercentage(sumObtained / studentCount) : 0;
    const avgPercentage = studentCount > 0 ? roundPercentage(sumPct / studentCount) : 0;
    const passPercentage =
      studentCount > 0 ? roundPercentage((passCount / studentCount) * 100) : 0;

    subjectAnalysis.push({
      subject: bucket.subject,
      totalMarks: bucket.totalMarks,
      studentCount,
      avgMarks,
      avgPercentage,
      passCount,
      failCount,
      passPercentage,
    });
  }

  return {
    summary: {
      totalStudents: stats.totalStudents,
      classAvgPercentage: stats.avgPercentage,
      passCount: stats.passCount,
      failCount: stats.failCount,
      subjectCount: subjectAnalysis.length,
    },
    subjectAnalysis,
    topStudents,
  };
}

module.exports = {
  calculateGrade,
  resolveEffectiveMarks,
  calculateStudentResult,
  calculateClassResults,
  calculateExamAnalysis,
};
