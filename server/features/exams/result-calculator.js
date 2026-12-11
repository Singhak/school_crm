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

function calculateClassResults(exam, allMarks, studentsById = new Map()) {
  const marksByStudent = new Map();

  for (const mark of allMarks) {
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

module.exports = {
  calculateGrade,
  calculateStudentResult,
  calculateClassResults,
};
