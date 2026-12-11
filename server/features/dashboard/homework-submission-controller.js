const mongoose = require('mongoose');
const { Homework } = require('./homework-model');
const { HomeworkSubmission } = require('./homework-submission-model');
const { Student } = require('../student/student-model');

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sendError(res, status, code, message) {
  return res.status(status).json({
    success: false,
    message,
    error: {
      code,
      message,
    },
  });
}

function serializeSubmission(doc, fallbackStudent = null) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const populated =
    obj.studentId && typeof obj.studentId === 'object' && obj.studentId.student_name
      ? obj.studentId
      : null;

  const student = populated
    ? {
        _id: populated._id,
        student_name: populated.student_name,
        admission_no: populated.admission_no || '',
        class_name: populated.class_name || '',
        section: populated.section || '',
      }
    : fallbackStudent
      ? {
          _id: fallbackStudent._id,
          student_name: fallbackStudent.student_name,
          admission_no: fallbackStudent.admission_no || '',
          class_name: fallbackStudent.class_name || '',
          section: fallbackStudent.section || '',
        }
      : null;

  return {
    ...obj,
    studentId: populated ? populated._id : obj.studentId,
    studentName: student ? student.student_name : '',
    student,
  };
}

function createHomeworkSubmissionController({
  HomeworkModel = Homework,
  HomeworkSubmissionModel = HomeworkSubmission,
  StudentModel = Student,
} = {}) {
  async function submitHomework(req, res) {
    try {
      const homeworkId = req.params.id;
      if (!mongoose.Types.ObjectId.isValid(homeworkId)) {
        return sendError(res, 400, 'INVALID_ID', 'Invalid Homework ID');
      }

      const homework = await HomeworkModel.findById(homeworkId);
      if (!homework) {
        return sendError(res, 404, 'NOT_FOUND', 'Homework nahi mila');
      }

      const body = req.body || {};
      const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
      if (!studentId || !mongoose.Types.ObjectId.isValid(studentId)) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Student select karna zaroori hai');
      }

      const student = await StudentModel.findById(studentId).select(
        'student_name admission_no class_name section'
      );
      if (!student) {
        return sendError(res, 404, 'NOT_FOUND', 'Student nahi mila');
      }

      const existing = await HomeworkSubmissionModel.findOne({ homeworkId, studentId });
      if (existing) {
        if (existing.status === 'Checked') {
          return sendError(
            res,
            400,
            'ALREADY_CHECKED',
            'Checked Homework par Submit nahi kar sakte'
          );
        }
        return sendError(
          res,
          400,
          'DUPLICATE_SUBMISSION',
          'Homework pehle se Submit ho chuka hai'
        );
      }

      const submitText = typeof body.submitText === 'string' ? body.submitText.trim() : '';
      if (!submitText) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Submit Text required hai');
      }

      const submitLink = typeof body.submitLink === 'string' ? body.submitLink.trim() : '';

      const created = await HomeworkSubmissionModel.create({
        homeworkId,
        studentId,
        submitText,
        submitLink,
        submittedAt: new Date(),
        status: 'Submitted',
      });

      return res.status(201).json({
        success: true,
        message: 'Homework submit ho gaya',
        data: serializeSubmission(created, student),
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return sendError(
          res,
          400,
          'DUPLICATE_SUBMISSION',
          'Homework pehle se Submit ho chuka hai'
        );
      }
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Homework submit karne me error aaya');
    }
  }

  async function listSubmissions(req, res) {
    try {
      const homeworkId = req.params.id;
      if (!mongoose.Types.ObjectId.isValid(homeworkId)) {
        return sendError(res, 400, 'INVALID_ID', 'Invalid Homework ID');
      }

      const homework = await HomeworkModel.findById(homeworkId).lean();
      if (!homework) {
        return sendError(res, 404, 'NOT_FOUND', 'Homework nahi mila');
      }

      const filter = { homeworkId };
      const rawStudentId =
        typeof req.query.studentId === 'string' ? req.query.studentId.trim() : '';
      if (rawStudentId) {
        if (!mongoose.Types.ObjectId.isValid(rawStudentId)) {
          return sendError(res, 400, 'INVALID_ID', 'Invalid Student ID');
        }
        filter.studentId = rawStudentId;
      }

      const studentFilter =
        homework.className && homework.className.toLowerCase() !== 'all'
          ? {
              status: 'active',
              class_name: { $regex: new RegExp(`^${escapeRegex(homework.className)}$`, 'i') },
            }
          : { status: 'active' };

      const [submissions, allSubmissions, classStudents] = await Promise.all([
        HomeworkSubmissionModel.find(filter)
          .populate('studentId', 'student_name admission_no class_name section')
          .sort({ submittedAt: -1, created_at: -1 }),
        HomeworkSubmissionModel.find({ homeworkId }).select('status').lean(),
        StudentModel.find(studentFilter)
          .select('student_name admission_no class_name section')
          .sort({ student_name: 1 })
          .lean(),
      ]);

      const studentsForDropdown =
        classStudents.length > 0
          ? classStudents
          : await StudentModel.find({ status: 'active' })
              .select('student_name admission_no class_name section')
              .sort({ student_name: 1 })
              .lean();

      const classStudentsCount = classStudents.length;
      const totalSubmissions = allSubmissions.length;
      const submittedCount = allSubmissions.filter((s) => s.status === 'Submitted').length;
      const checkedCount = allSubmissions.filter((s) => s.status === 'Checked').length;
      const pendingCount = Math.max(0, classStudentsCount - totalSubmissions);

      return res.status(200).json({
        success: true,
        data: submissions.map((s) => serializeSubmission(s)),
        students: studentsForDropdown,
        stats: {
          totalSubmissions,
          submittedCount,
          checkedCount,
          pendingCount,
          classStudentsCount,
        },
      });
    } catch (err) {
      return sendError(
        res,
        500,
        'SERVER_ERROR',
        err.message || 'Submissions fetch karne me error aaya'
      );
    }
  }

  async function checkSubmission(req, res) {
    try {
      const submissionId = req.params.id;
      if (!mongoose.Types.ObjectId.isValid(submissionId)) {
        return sendError(res, 400, 'INVALID_ID', 'Invalid Submission ID');
      }

      const submission = await HomeworkSubmissionModel.findById(submissionId);
      if (!submission) {
        return sendError(res, 404, 'NOT_FOUND', 'Submission nahi mila');
      }

      const body = req.body || {};
      if (typeof body.remark === 'string') {
        submission.remark = body.remark.trim();
      }

      if (Object.prototype.hasOwnProperty.call(body, 'marks')) {
        if (body.marks === null || body.marks === undefined || String(body.marks).trim() === '') {
          submission.marks = null;
        } else {
          const parsedMarks = Number(body.marks);
          if (Number.isNaN(parsedMarks) || parsedMarks < 0) {
            return sendError(res, 400, 'VALIDATION_ERROR', 'Marks valid number hona chahiye');
          }
          submission.marks = parsedMarks;
        }
      }

      submission.status = 'Checked';
      await submission.save();
      await submission.populate('studentId', 'student_name admission_no class_name section');

      return res.status(200).json({
        success: true,
        message: 'Homework check ho gaya',
        data: serializeSubmission(submission),
      });
    } catch (err) {
      return sendError(
        res,
        500,
        'SERVER_ERROR',
        err.message || 'Submission check karne me error aaya'
      );
    }
  }

  async function editSubmissionBlocked(req, res) {
    return sendError(
      res,
      400,
      'EDIT_NOT_ALLOWED',
      'Submit ke baad Edit nahi kar sakte'
    );
  }

  return {
    submitHomework,
    listSubmissions,
    checkSubmission,
    editSubmissionBlocked,
  };
}

module.exports = {
  createHomeworkSubmissionController,
};
