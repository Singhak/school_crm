const mongoose = require('mongoose');
const { Homework } = require('./homework-model');
const { HomeworkSubmission } = require('./homework-submission-model');
const { Student } = require('../student/student-model');
const { paginateArray } = require('../../utils/pagination');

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
        return sendError(res, 404, 'NOT_FOUND', 'Homework not found.');
      }

      const body = req.body || {};
      const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
      if (!studentId || !mongoose.Types.ObjectId.isValid(studentId)) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Please select a student.');
      }

      const student = await StudentModel.findById(studentId).select(
        'student_name admission_no class_name section'
      );
      if (!student) {
        return sendError(res, 404, 'NOT_FOUND', 'Student not found.');
      }

      const existing = await HomeworkSubmissionModel.findOne({ homeworkId, studentId });
      if (existing) {
        if (existing.status === 'Checked') {
          return sendError(
            res,
            400,
            'ALREADY_CHECKED',
            'You cannot submit a checked homework.'
          );
        }
        return sendError(
          res,
          400,
          'DUPLICATE_SUBMISSION',
          'This homework has already been submitted.'
        );
      }

      const submitText = typeof body.submitText === 'string' ? body.submitText.trim() : '';
      if (!submitText) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Submission text is required.');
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
        message: 'Homework submitted successfully.',
        data: serializeSubmission(created, student),
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return sendError(
          res,
          400,
          'DUPLICATE_SUBMISSION',
          'This homework has already been submitted.'
        );
      }
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to submit homework.');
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
        return sendError(res, 404, 'NOT_FOUND', 'Homework not found.');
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

      const serialized = submissions.map((s) => serializeSubmission(s));
      const { data, pagination } = paginateArray(serialized, req.query);

      return res.status(200).json({
        success: true,
        data,
        students: studentsForDropdown,
        stats: {
          totalSubmissions,
          submittedCount,
          checkedCount,
          pendingCount,
          classStudentsCount,
        },
        pagination,
      });
    } catch (err) {
      return sendError(
        res,
        500,
        'SERVER_ERROR',
        err.message || 'Unable to fetch submissions.'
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
        return sendError(res, 404, 'NOT_FOUND', 'Submission not found.');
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
            return sendError(res, 400, 'VALIDATION_ERROR', 'Marks must be a valid number.');
          }
          submission.marks = parsedMarks;
        }
      }

      submission.status = 'Checked';
      await submission.save();
      await submission.populate('studentId', 'student_name admission_no class_name section');

      return res.status(200).json({
        success: true,
        message: 'Homework checked successfully.',
        data: serializeSubmission(submission),
      });
    } catch (err) {
      return sendError(
        res,
        500,
        'SERVER_ERROR',
        err.message || 'Unable to check submission.'
      );
    }
  }

  async function editSubmissionBlocked(req, res) {
    return sendError(
      res,
      400,
      'EDIT_NOT_ALLOWED',
      'You cannot edit after submitting.'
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
