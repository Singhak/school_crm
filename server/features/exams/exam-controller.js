const mongoose = require('mongoose');
const { Exam } = require('./exam-model');
const { Marks } = require('./marks-model');
const { Student } = require('../student/student-model');
const { validateExamInput, validateMarksInput } = require('./exam-validator');
const { calculateClassResults } = require('./result-calculator');

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createExamController({
  ExamModel = Exam,
  MarksModel = Marks,
  StudentModel = Student,
} = {}) {
  async function findDuplicateExam({ name, className, academicYear, excludeId = null }) {
    const query = {
      name: { $regex: new RegExp(`^${escapeRegex(name)}$`, 'i') },
      className: { $regex: new RegExp(`^${escapeRegex(className)}$`, 'i') },
      academicYear: { $regex: new RegExp(`^${escapeRegex(academicYear)}$`, 'i') },
    };
    const existing = await ExamModel.findOne(query);
    if (!existing) return null;
    if (excludeId && String(existing._id) === String(excludeId)) return null;
    return existing;
  }

  async function createExam(req, res) {
    try {
      const { valid, errors, sanitized } = validateExamInput(req.body);
      if (!valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: errors[0],
            details: errors,
          },
        });
      }

      const duplicate = await findDuplicateExam(sanitized);
      if (duplicate) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_EXAM',
            message: 'Ye Exam pehle se hai',
          },
        });
      }

      const created = await ExamModel.create(sanitized);

      return res.status(201).json({
        success: true,
        message: 'Exam save ho gaya',
        data: created,
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_EXAM',
            message: 'Ye Exam pehle se hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Exam banane me error aaya',
        },
      });
    }
  }

  async function listExams(req, res) {
    try {
      const filter = {};
      const classFilter = String(req.query.class || req.query.className || '').trim();
      const yearFilter = String(req.query.year || req.query.academicYear || '').trim();
      const searchFilter = String(req.query.search || '').trim();
      const statusFilter = String(req.query.status || '').trim();

      if (classFilter) {
        filter.className = classFilter;
      }
      if (yearFilter) {
        filter.academicYear = yearFilter;
      }
      if (statusFilter) {
        filter.status = statusFilter;
      }
      if (searchFilter) {
        filter.name = { $regex: new RegExp(escapeRegex(searchFilter), 'i') };
      }

      const list = await ExamModel.find(filter).sort({ created_at: -1 });

      return res.status(200).json({
        success: true,
        data: list,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Exam list lane me error aaya',
        },
      });
    }
  }

  async function getExamById(req, res) {
    try {
      const { id } = req.params;
      const item = await ExamModel.findById(id);

      if (!item) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam nahi mila',
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: item,
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam nahi mila',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Exam lane me error aaya',
        },
      });
    }
  }

  async function updateExam(req, res) {
    try {
      const { id } = req.params;
      const existing = await ExamModel.findById(id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam nahi mila',
          },
        });
      }

      if (existing.status === 'Published') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PUBLISHED_EXAM_EDIT_BLOCKED',
            message: 'Published Exam Edit nahi kar sakte',
          },
        });
      }

      const { valid, errors, sanitized } = validateExamInput(req.body);
      if (!valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: errors[0],
            details: errors,
          },
        });
      }

      const duplicate = await findDuplicateExam({ ...sanitized, excludeId: id });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_EXAM',
            message: 'Ye Exam pehle se hai',
          },
        });
      }

      const updated = await ExamModel.findByIdAndUpdate(
        id,
        { $set: sanitized },
        { new: true, runValidators: true }
      );

      return res.status(200).json({
        success: true,
        message: 'Exam update ho gaya',
        data: updated,
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam nahi mila',
          },
        });
      }
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_EXAM',
            message: 'Ye Exam pehle se hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Exam update karne me error aaya',
        },
      });
    }
  }

  async function getExamMarks(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam nahi mila',
          },
        });
      }

      const exam = await ExamModel.findById(id);
      if (!exam) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam nahi mila',
          },
        });
      }

      const query = { examId: exam._id };
      const studentId = String(req.query.studentId || '').trim();
      if (studentId) {
        if (!mongoose.Types.ObjectId.isValid(studentId)) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Student ID sahi nahi hai',
            },
          });
        }
        query.studentId = studentId;
      }

      const marksList = await MarksModel.find(query).sort({ enteredAt: 1, created_at: 1 });

      return res.status(200).json({
        success: true,
        data: marksList,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Marks lane me error aaya',
        },
      });
    }
  }

  async function saveExamMarks(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam nahi mila',
          },
        });
      }

      const exam = await ExamModel.findById(id);
      if (!exam) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam nahi mila',
          },
        });
      }

      if (exam.status === 'Published') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PUBLISHED_EXAM_MARKS_BLOCKED',
            message: 'Published Exam me Marks nahi dal sakte',
          },
        });
      }

      const { valid, code, errors, sanitized } = validateMarksInput(req.body, exam);
      if (!valid) {
        return res.status(code === 'DUPLICATE_MARKS' ? 409 : 400).json({
          success: false,
          error: {
            code,
            message: errors[0],
            details: errors,
          },
        });
      }

      const duplicateFilter = {
        examId: exam._id,
        $or: sanitized.map((entry) => ({
          studentId: entry.studentId,
          subject: entry.subject,
        })),
      };

      const existing = await MarksModel.findOne(duplicateFilter);
      if (existing) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_MARKS',
            message: 'Marks pehle se dale gaye hain',
          },
        });
      }

      const enteredBy = (req.user && (req.user.name || req.user.id)) || 'Teacher';
      const enteredAt = new Date();
      const docsToInsert = sanitized.map((entry) => ({
        ...entry,
        enteredBy,
        enteredAt,
      }));

      const created = await MarksModel.insertMany(docsToInsert);

      return res.status(201).json({
        success: true,
        message: 'Marks save ho gaye',
        data: created,
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_MARKS',
            message: 'Marks pehle se dale gaye hain',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Marks save karne me error aaya',
        },
      });
    }
  }

  async function loadExamAndCalculatedResults(examId) {
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      return { error: { status: 404, code: 'NOT_FOUND', message: 'Exam nahi mila' } };
    }

    const exam = await ExamModel.findById(examId).lean();
    if (!exam) {
      return { error: { status: 404, code: 'NOT_FOUND', message: 'Exam nahi mila' } };
    }

    const allMarks = await MarksModel.find({ examId: exam._id }).lean();
    const studentIds = [...new Set(allMarks.map((m) => String(m.studentId)))];
    const students =
      studentIds.length > 0 ? await StudentModel.find({ _id: { $in: studentIds } }).lean() : [];
    const studentsById = new Map(students.map((s) => [String(s._id), s]));

    const calculated = calculateClassResults(exam, allMarks, studentsById);
    return { exam, ...calculated };
  }

  async function getExamResult(req, res) {
    try {
      const { id } = req.params;
      const studentId = String(req.query.studentId || '').trim();

      if (studentId && !mongoose.Types.ObjectId.isValid(studentId)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Student ID sahi nahi hai',
          },
        });
      }

      const outcome = await loadExamAndCalculatedResults(id);
      if (outcome.error) {
        return res.status(outcome.error.status).json({
          success: false,
          error: {
            code: outcome.error.code,
            message: outcome.error.message,
          },
        });
      }

      if (studentId) {
        const studentResult = outcome.results.find((r) => r.studentId === studentId) || null;
        return res.status(200).json({
          success: true,
          data: studentResult,
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          exam: outcome.exam,
          results: outcome.results,
          stats: outcome.stats,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Result lane me error aaya',
        },
      });
    }
  }

  async function getClassWiseResult(req, res) {
    try {
      const { id } = req.params;
      const outcome = await loadExamAndCalculatedResults(id);
      if (outcome.error) {
        return res.status(outcome.error.status).json({
          success: false,
          error: {
            code: outcome.error.code,
            message: outcome.error.message,
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          exam: outcome.exam,
          results: outcome.results,
          stats: outcome.stats,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Class-wise Result lane me error aaya',
        },
      });
    }
  }

  async function getReportCard(req, res) {
    try {
      const { id, studentId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(studentId)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Student ID sahi nahi hai',
          },
        });
      }

      const outcome = await loadExamAndCalculatedResults(id);
      if (outcome.error) {
        return res.status(outcome.error.status).json({
          success: false,
          error: {
            code: outcome.error.code,
            message: outcome.error.message,
          },
        });
      }

      const studentResult = outcome.results.find((r) => r.studentId === String(studentId));
      if (!studentResult) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Marks abhi nahi dale gaye',
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          exam: {
            _id: outcome.exam._id,
            name: outcome.exam.name,
            className: outcome.exam.className,
            academicYear: outcome.exam.academicYear,
            examDate: outcome.exam.examDate,
            status: outcome.exam.status,
          },
          student: {
            _id: studentResult.studentId,
            student_name: studentResult.studentName,
            admission_no: studentResult.admissionNo,
            class_name: studentResult.className,
            section: studentResult.section,
            roll_no: studentResult.rollNo,
            parent_name: studentResult.parentName,
          },
          subjects: studentResult.subjects,
          summary: {
            totalObtained: studentResult.totalObtained,
            totalMarks: studentResult.totalMarks,
            percentage: studentResult.percentage,
            grade: studentResult.grade,
            result: studentResult.result,
            rank: studentResult.rank,
            totalStudents: outcome.stats.totalStudents,
          },
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Report Card lane me error aaya',
        },
      });
    }
  }

  return {
    createExam,
    listExams,
    getExamById,
    updateExam,
    getExamMarks,
    saveExamMarks,
    getExamResult,
    getClassWiseResult,
    getReportCard,
  };
}

module.exports = {
  createExamController,
};
