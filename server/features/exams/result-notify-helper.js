const MAX_BULK_NOTIFY = 50;

/**
 * Build WhatsApp notification message for a student's published exam result.
 */
function buildResultNotificationMessage({
  parentName,
  studentName,
  examName,
  totalObtained,
  totalMarks,
  percentage,
  grade,
  result,
  schoolName = process.env.SCHOOL_NAME || 'School CRM Academy',
}) {
  const safeParent = String(parentName || '').trim() || 'Parent';
  const safeStudent = String(studentName || '').trim() || 'Student';
  const safeExam = String(examName || '').trim() || 'Exam';
  return `Hello ${safeParent}, ${safeStudent}'s result for ${safeExam} has been published. Total: ${totalObtained}/${totalMarks}, Percentage: ${percentage}%, Grade: ${grade}, Result: ${result} - ${schoolName}`;
}

module.exports = {
  MAX_BULK_NOTIFY,
  buildResultNotificationMessage,
};
