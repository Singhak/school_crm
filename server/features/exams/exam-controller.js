const mongoose = require('mongoose');
const { Exam } = require('./exam-model');
const { Marks } = require('./marks-model');
const { ResultNotification } = require('./result-notification-model');
const { Student } = require('../student/student-model');
const { TeacherAssign } = require('../teachers/teacher-assign-model');
const { Teacher } = require('../teachers/teacher-model');
const {
  isTeacherRole,
  getTeacherAssignments,
  isClassAssigned,
  isSubjectAssigned,
  sendScopeForbidden,
} = require('../../middlewares/teacher-scope');
const {
  validateExamInput,
  validateMarksInput,
  validateMarksCorrectionInput,
} = require('./exam-validator');
const { paginateArray } = require('../../utils/pagination');
const {
  calculateClassResults,
  resolveEffectiveMarks,
  calculateExamAnalysis,
} = require('./result-calculator');
const { MAX_BULK_NOTIFY, buildResultNotificationMessage } = require('./result-notify-helper');

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createExamController({
  ExamModel = Exam,
  MarksModel = Marks,
  StudentModel = Student,
  ResultNotificationModel = ResultNotification,
  TeacherAssignModel = TeacherAssign,
  TeacherModel = Teacher,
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
            message: 'This exam already exists.',
          },
        });
      }

      const created = await ExamModel.create(sanitized);

      return res.status(201).json({
        success: true,
        message: 'Exam saved successfully.',
        data: created,
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_EXAM',
            message: 'This exam already exists.',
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
      const { data, pagination } = paginateArray(list, req.query);

      return res.status(200).json({
        success: true,
        data,
        pagination,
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
            message: 'Exam not found.',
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
            message: 'Exam not found.',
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
            message: 'Exam not found.',
          },
        });
      }

      if (existing.status === 'Published') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PUBLISHED_EXAM_EDIT_BLOCKED',
            message: 'Cannot edit a published exam.',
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
            message: 'This exam already exists.',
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
        message: 'Exam updated successfully.',
        data: updated,
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam not found.',
          },
        });
      }
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_EXAM',
            message: 'This exam already exists.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to update exam.',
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
            message: 'Exam not found.',
          },
        });
      }

      const exam = await ExamModel.findById(id);
      if (!exam) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam not found.',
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
              message: 'Invalid student ID.',
            },
          });
        }
        query.studentId = studentId;
      }

      const marksList = await MarksModel.find(query).sort({ enteredAt: 1, created_at: 1 }).lean();

      return res.status(200).json({
        success: true,
        data: resolveEffectiveMarks(marksList),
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
            message: 'Exam not found.',
          },
        });
      }

      const exam = await ExamModel.findById(id);
      if (!exam) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam not found.',
          },
        });
      }

      if (exam.status === 'Published') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PUBLISHED_EXAM_MARKS_BLOCKED',
            message: 'Cannot enter marks for a published exam.',
          },
        });
      }

      let teacherAssignments = null;
      if (isTeacherRole(req)) {
        const hasDbOrMock =
          TeacherAssignModel !== TeacherAssign ||
          (TeacherAssign.db && TeacherAssign.db.readyState === 1);
        if (hasDbOrMock) {
          const scope = await getTeacherAssignments(req, {
            TeacherAssignModel,
            TeacherModel,
          });
          teacherAssignments = scope.assignments;
          if (!isClassAssigned(teacherAssignments, exam.className)) {
            return sendScopeForbidden(
              res,
              'You can only enter marks for your assigned classes.'
            );
          }
        }
      }

      const rawMode =
        req.body && !Array.isArray(req.body) && typeof req.body.duplicateMode === 'string'
          ? req.body.duplicateMode.trim().toLowerCase()
          : 'block';
      const duplicateMode = ['skip', 'overwrite'].includes(rawMode) ? rawMode : 'block';

      const { valid, code, errors, sanitized, skippedInPayload } = validateMarksInput(
        req.body,
        exam,
        { duplicateMode }
      );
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

      if (teacherAssignments) {
        const unauthorizedSubject = sanitized.some(
          (entry) => !isSubjectAssigned(teacherAssignments, exam.className, entry.subject)
        );
        if (unauthorizedSubject) {
          return sendScopeForbidden(
            res,
            'You can only enter marks for your assigned subject and class.'
          );
        }
      }

      const uniqueStudentIds = [...new Set(sanitized.map((entry) => String(entry.studentId)))];
      const studentDocs = await StudentModel.find({ _id: { $in: uniqueStudentIds } })
        .select('_id student_name class_name section')
        .lean();
      const studentMap = new Map(studentDocs.map((s) => [String(s._id), s]));
      const normalizedExamClass = String(exam.className || '').trim().toLowerCase();

      for (const sid of uniqueStudentIds) {
        const studentDoc = studentMap.get(sid);
        if (!studentDoc) {
          if (teacherAssignments) {
            return sendScopeForbidden(
              res,
              'You can only enter marks for students in your assigned class.'
            );
          }
          continue;
        }

        const studentClass = String(studentDoc.class_name || '').trim().toLowerCase();
        if (studentClass !== normalizedExamClass) {
          if (teacherAssignments) {
            return sendScopeForbidden(
              res,
              `Student "${studentDoc.student_name}" does not belong to your assigned class (${exam.className}).`
            );
          }
          return res.status(400).json({
            success: false,
            error: {
              code: 'STUDENT_CLASS_MISMATCH',
              message: `Student "${studentDoc.student_name}" does not belong to ${exam.className}.`,
            },
          });
        }

        if (
          teacherAssignments &&
          !isClassAssigned(teacherAssignments, studentDoc.class_name, studentDoc.section)
        ) {
          return sendScopeForbidden(
            res,
            `You can only enter marks for students in your assigned class and section.`
          );
        }
      }

      const duplicateFilter = {
        examId: exam._id,
        type: { $ne: 'correction' },
        $or: sanitized.map((entry) => ({
          studentId: entry.studentId,
          subject: entry.subject,
        })),
      };

      const enteredBy = (req.user && (req.user.name || req.user.id)) || 'Teacher';
      const enteredAt = new Date();

      if (duplicateMode === 'block') {
        const existing = await MarksModel.findOne(duplicateFilter);
        if (existing) {
          return res.status(409).json({
            success: false,
            error: {
              code: 'DUPLICATE_MARKS',
              message: 'Marks have already been entered.',
            },
          });
        }

        const docsToInsert = sanitized.map((entry) => ({
          ...entry,
          enteredBy,
          enteredAt,
        }));

        const created = await MarksModel.insertMany(docsToInsert);

        return res.status(201).json({
          success: true,
          message: 'Marks saved successfully.',
          data: created,
        });
      }

      const existingDocs = await MarksModel.find(duplicateFilter).lean();
      const existingMap = new Map(
        existingDocs.map((doc) => [
          `${String(doc.studentId)}::${String(doc.subject).toLowerCase()}`,
          doc,
        ])
      );

      if (duplicateMode === 'skip') {
        const toInsert = [];
        let skippedExisting = 0;

        sanitized.forEach((entry) => {
          const key = `${String(entry.studentId)}::${entry.subject.toLowerCase()}`;
          if (existingMap.has(key)) {
            skippedExisting += 1;
          } else {
            toInsert.push({ ...entry, enteredBy, enteredAt });
          }
        });

        const created = toInsert.length > 0 ? await MarksModel.insertMany(toInsert) : [];
        const totalSkipped = skippedExisting + (skippedInPayload || 0);

        return res.status(201).json({
          success: true,
          message:
            created.length > 0
              ? `Marks saved: ${created.length} added${totalSkipped > 0 ? `, ${totalSkipped} duplicate(s) skipped` : ''}.`
              : `No new marks saved (${totalSkipped} duplicate(s) skipped).`,
          data: created,
          meta: {
            insertedCount: created.length,
            updatedCount: 0,
            skippedCount: totalSkipped,
          },
        });
      }

      // duplicateMode === 'overwrite'
      const toInsert = [];
      const bulkOps = [];

      sanitized.forEach((entry) => {
        const key = `${String(entry.studentId)}::${entry.subject.toLowerCase()}`;
        const existingDoc = existingMap.get(key);
        if (existingDoc) {
          bulkOps.push({
            updateOne: {
              filter: { _id: existingDoc._id },
              update: {
                $set: {
                  marksObtained: entry.marksObtained,
                  totalMarks: entry.totalMarks,
                  isAbsent: entry.isAbsent,
                  enteredBy,
                  enteredAt,
                },
              },
            },
          });
        } else {
          toInsert.push({ ...entry, enteredBy, enteredAt });
        }
      });

      const created = toInsert.length > 0 ? await MarksModel.insertMany(toInsert) : [];
      if (bulkOps.length > 0) {
        await MarksModel.bulkWrite(bulkOps);
      }

      return res.status(201).json({
        success: true,
        message: `Marks saved: ${created.length} added, ${bulkOps.length} updated.`,
        data: created,
        meta: {
          insertedCount: created.length,
          updatedCount: bulkOps.length,
          skippedCount: skippedInPayload || 0,
        },
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_MARKS',
            message: 'Marks have already been entered.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to save marks.',
        },
      });
    }
  }

  async function loadExamAndCalculatedResults(examId) {
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      return { error: { status: 404, code: 'NOT_FOUND', message: 'Exam not found.' } };
    }

    const exam = await ExamModel.findById(examId).lean();
    if (!exam) {
      return { error: { status: 404, code: 'NOT_FOUND', message: 'Exam not found.' } };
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
            message: 'Invalid student ID.',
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

      const { data: pagedResults, pagination } = paginateArray(outcome.results, req.query);

      return res.status(200).json({
        success: true,
        data: {
          exam: outcome.exam,
          results: pagedResults,
          stats: outcome.stats,
          pagination,
        },
        pagination,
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

      const { data: pagedResults, pagination } = paginateArray(outcome.results, req.query);

      return res.status(200).json({
        success: true,
        data: {
          exam: outcome.exam,
          results: pagedResults,
          stats: outcome.stats,
          pagination,
        },
        pagination,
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
            message: 'Invalid student ID.',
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
            message: 'No marks have been entered yet.',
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

  async function publishExam(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam not found.',
          },
        });
      }

      const exam = await ExamModel.findById(id);
      if (!exam) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam not found.',
          },
        });
      }

      if (exam.status === 'Published') {
        return res.status(409).json({
          success: false,
          error: {
            code: 'ALREADY_PUBLISHED',
            message: 'Result is already published.',
          },
        });
      }

      exam.status = 'Published';
      await exam.save();

      return res.status(200).json({
        success: true,
        message: 'Result published successfully.',
        data: exam,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to publish result.',
        },
      });
    }
  }

  async function notifyStudentResult(req, res) {
    try {
      const { id, studentId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(studentId)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid student ID.',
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

      if (outcome.exam.status !== 'Published') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'EXAM_NOT_PUBLISHED',
            message: 'Please publish the result first.',
          },
        });
      }

      const existing = await ResultNotificationModel.findOne({
        examId: outcome.exam._id,
        studentId,
        status: 'Sent',
      });
      if (existing) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_NOTIFICATION',
            message: 'Notification for this exam has already been sent.',
          },
        });
      }

      const studentResult = outcome.results.find((r) => r.studentId === String(studentId));
      if (!studentResult) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Student result not found.',
          },
        });
      }

      const message = buildResultNotificationMessage({
        parentName: studentResult.parentName,
        studentName: studentResult.studentName,
        examName: outcome.exam.name,
        totalObtained: studentResult.totalObtained,
        totalMarks: studentResult.totalMarks,
        percentage: studentResult.percentage,
        grade: studentResult.grade,
        result: studentResult.result,
      });

      const sentBy = (req.user && (req.user.name || req.user.id)) || 'Admin';

      if (studentResult.mobile && !/^\d{10}$/.test(String(studentResult.mobile).trim())) {
        await ResultNotificationModel.create({
          examId: outcome.exam._id,
          studentId,
          message,
          channel: 'WhatsApp',
          status: 'Failed',
          sentAt: new Date(),
          sentBy,
        });
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_MOBILE',
            message: 'Parent mobile number must be 10 digits.',
          },
        });
      }

      console.log(`[WhatsApp Result Notify] Student: ${studentResult.studentName} (${studentResult.mobile || 'N/A'}) -> ${message}`);

      const created = await ResultNotificationModel.create({
        examId: outcome.exam._id,
        studentId,
        message,
        channel: 'WhatsApp',
        status: 'Sent',
        sentAt: new Date(),
        sentBy,
      });

      return res.status(201).json({
        success: true,
        message: 'Notification sent successfully.',
        data: created,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to send notification.',
        },
      });
    }
  }

  async function bulkNotifyResult(req, res) {
    try {
      const { id } = req.params;
      const requestedIds = Array.isArray(req.body && req.body.studentIds)
        ? req.body.studentIds.map((sid) => String(sid).trim()).filter(Boolean)
        : null;

      if (requestedIds && requestedIds.length > MAX_BULK_NOTIFY) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'BULK_LIMIT_EXCEEDED',
            message: `Cannot notify more than ${MAX_BULK_NOTIFY} students at once.`,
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

      if (outcome.exam.status !== 'Published') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'EXAM_NOT_PUBLISHED',
            message: 'Please publish the result first.',
          },
        });
      }

      const existingSent = await ResultNotificationModel.find({
        examId: outcome.exam._id,
        status: 'Sent',
      }).lean();
      const alreadySentSet = new Set(existingSent.map((n) => String(n.studentId)));

      let candidates = outcome.results;
      if (requestedIds && requestedIds.length > 0) {
        const requestedSet = new Set(requestedIds);
        candidates = candidates.filter((r) => requestedSet.has(r.studentId));
      }

      const pendingCandidates = candidates.filter((r) => !alreadySentSet.has(r.studentId));
      const skippedCount = candidates.length - pendingCandidates.length;
      const batch = pendingCandidates.slice(0, MAX_BULK_NOTIFY);

      if (batch.length === 0) {
        return res.status(200).json({
          success: true,
          message: 'All students have already been notified.',
          data: {
            sentCount: 0,
            skippedCount,
            failedCount: 0,
            notifications: [],
          },
        });
      }

      const sentBy = (req.user && (req.user.name || req.user.id)) || 'Admin';
      const now = new Date();
      const docsToInsert = [];
      let failedCount = 0;

      for (const studentResult of batch) {
        const message = buildResultNotificationMessage({
          parentName: studentResult.parentName,
          studentName: studentResult.studentName,
          examName: outcome.exam.name,
          totalObtained: studentResult.totalObtained,
          totalMarks: studentResult.totalMarks,
          percentage: studentResult.percentage,
          grade: studentResult.grade,
          result: studentResult.result,
        });

        const hasInvalidMobile =
          studentResult.mobile && !/^\d{10}$/.test(String(studentResult.mobile).trim());

        if (hasInvalidMobile) {
          failedCount += 1;
          docsToInsert.push({
            examId: outcome.exam._id,
            studentId: studentResult.studentId,
            message,
            channel: 'WhatsApp',
            status: 'Failed',
            sentAt: now,
            sentBy,
          });
        } else {
          console.log(`[WhatsApp Result Bulk Notify] Student: ${studentResult.studentName} (${studentResult.mobile || 'N/A'}) -> ${message}`);
          docsToInsert.push({
            examId: outcome.exam._id,
            studentId: studentResult.studentId,
            message,
            channel: 'WhatsApp',
            status: 'Sent',
            sentAt: now,
            sentBy,
          });
        }
      }

      const created = await ResultNotificationModel.insertMany(docsToInsert);
      const sentCount = docsToInsert.length - failedCount;

      return res.status(201).json({
        success: true,
        message: `${sentCount} parent(s) notified successfully.`,
        data: {
          sentCount,
          skippedCount,
          failedCount,
          notifications: created,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to send bulk notifications.',
        },
      });
    }
  }

  async function getResultNotifyHistory(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam not found.',
          },
        });
      }

      const filter = { examId: id };
      const studentId = String(req.query.studentId || '').trim();
      if (studentId) {
        if (!mongoose.Types.ObjectId.isValid(studentId)) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid student ID.',
            },
          });
        }
        filter.studentId = studentId;
      }

      const list = await ResultNotificationModel.find(filter).sort({ sentAt: -1 }).lean();
      const { data, pagination } = paginateArray(list, req.query);

      return res.status(200).json({
        success: true,
        data,
        pagination,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Notification history lane me error aaya',
        },
      });
    }
  }

  async function createMarksCorrection(req, res) {
    try {
      const validation = validateMarksCorrectionInput(req.body);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: validation.code || 'VALIDATION_ERROR',
            message: validation.message,
          },
        });
      }

      const { examId, studentId, subject, newMarks, reason } = validation.sanitized;

      const exam = await ExamModel.findById(examId).lean();
      if (!exam) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam not found.',
          },
        });
      }

      const subjectRegex = new RegExp(`^${escapeRegex(subject)}$`, 'i');
      const allSubjectMarks = await MarksModel.find({
        examId: exam._id,
        studentId,
        subject: subjectRegex,
      })
        .sort({ correctedAt: 1, enteredAt: 1, created_at: 1 })
        .lean();

      if (allSubjectMarks.length === 0) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Original marks entry not found.',
          },
        });
      }

      const originalMark =
        allSubjectMarks.find((m) => m.type !== 'correction') || allSubjectMarks[0];
      const effectiveMarks = resolveEffectiveMarks(allSubjectMarks);
      const currentEffective = effectiveMarks[0] || originalMark;

      if (newMarks < 0 || newMarks > originalMark.totalMarks) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Marks must be between 0 and total marks.',
          },
        });
      }

      const correctedBy = (req.user && (req.user.name || req.user.id)) || 'Admin';
      const now = new Date();

      const correctionDoc = await MarksModel.create({
        examId: originalMark.examId,
        studentId: originalMark.studentId,
        subject: originalMark.subject,
        marksObtained: newMarks,
        originalMarks: currentEffective.isAbsent ? -1 : currentEffective.marksObtained,
        totalMarks: originalMark.totalMarks,
        isAbsent: false,
        type: 'correction',
        linkedMarksId: originalMark._id,
        reason,
        correctedBy,
        correctedAt: now,
        enteredBy: correctedBy,
        enteredAt: now,
      });

      const outcome = await loadExamAndCalculatedResults(examId);
      const updatedStudentResult =
        outcome && !outcome.error
          ? outcome.results.find((r) => r.studentId === String(studentId)) || null
          : null;

      return res.status(201).json({
        success: true,
        message: 'Marks correction saved successfully.',
        data: {
          correction: correctionDoc,
          updatedResult: updatedStudentResult,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to save marks correction.',
        },
      });
    }
  }

  async function getMarksLedger(req, res) {
    try {
      const studentId = String(req.query.studentId || '').trim();
      const examId = String(req.query.examId || '').trim();

      const filter = {};
      if (studentId) {
        if (!mongoose.Types.ObjectId.isValid(studentId)) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid student ID.',
            },
          });
        }
        filter.studentId = studentId;
      }

      if (examId) {
        if (!mongoose.Types.ObjectId.isValid(examId)) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid exam ID.',
            },
          });
        }
        filter.examId = examId;
      }

      const marksDocs = await MarksModel.find(filter)
        .sort({ correctedAt: 1, enteredAt: 1, created_at: 1 })
        .lean();

      const examIds = [...new Set(marksDocs.map((m) => String(m.examId)))];
      const studentIds = [...new Set(marksDocs.map((m) => String(m.studentId)))];

      const [exams, students] = await Promise.all([
        examIds.length > 0 ? ExamModel.find({ _id: { $in: examIds } }).lean() : [],
        studentIds.length > 0 ? StudentModel.find({ _id: { $in: studentIds } }).lean() : [],
      ]);

      const examsById = new Map(exams.map((e) => [String(e._id), e]));
      const studentsById = new Map(students.map((s) => [String(s._id), s]));

      const originalByKey = new Map();
      for (const doc of marksDocs) {
        if (doc.type !== 'correction') {
          const key = `${String(doc.examId)}::${String(doc.studentId)}::${String(doc.subject).toLowerCase()}`;
          originalByKey.set(key, doc);
        }
      }

      let originalCount = 0;
      let correctionCount = 0;

      const entries = marksDocs.map((doc) => {
        const isCorrection = doc.type === 'correction';
        if (isCorrection) {
          correctionCount += 1;
        } else {
          originalCount += 1;
        }

        const exam = examsById.get(String(doc.examId)) || null;
        const student = studentsById.get(String(doc.studentId)) || null;
        const key = `${String(doc.examId)}::${String(doc.studentId)}::${String(doc.subject).toLowerCase()}`;
        const origDoc = originalByKey.get(key) || null;

        const origMarksVal = isCorrection
          ? (doc.originalMarks !== null && doc.originalMarks !== undefined
              ? doc.originalMarks
              : origDoc
                ? origDoc.marksObtained
                : null)
          : doc.isAbsent
            ? -1
            : doc.marksObtained;

        return {
          _id: doc._id,
          examId: doc.examId,
          examName: exam ? exam.name : '',
          className: exam ? exam.className : '',
          studentId: doc.studentId,
          studentName: student ? student.student_name : '',
          admissionNo: student ? student.admission_no : '',
          subject: doc.subject,
          totalMarks: doc.totalMarks,
          originalMarks: origMarksVal,
          newMarks: doc.isAbsent ? -1 : doc.marksObtained,
          marksObtained: doc.marksObtained,
          isAbsent: Boolean(doc.isAbsent),
          type: isCorrection ? 'correction' : 'original',
          linkedMarksId: doc.linkedMarksId || null,
          reason: isCorrection ? doc.reason || '' : 'Initial Marks Entry',
          correctedBy: isCorrection
            ? doc.correctedBy || doc.enteredBy || 'Admin'
            : doc.enteredBy || 'Teacher',
          date: isCorrection
            ? doc.correctedAt || doc.enteredAt || doc.created_at
            : doc.enteredAt || doc.created_at,
        };
      });

      const { data: pagedEntries, pagination } = paginateArray(entries, req.query);

      return res.status(200).json({
        success: true,
        data: {
          entries: pagedEntries,
          summary: {
            totalEntries: entries.length,
            originalCount,
            correctionCount,
          },
          pagination,
        },
        pagination,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Marks ledger lane me error aaya',
        },
      });
    }
  }

  async function getExamAnalysis(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam not found.',
          },
        });
      }

      const exam = await ExamModel.findById(id).lean();
      if (!exam) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Exam not found.',
          },
        });
      }

      const allMarks = await MarksModel.find({ examId: exam._id }).lean();
      const studentIds = [...new Set(allMarks.map((m) => String(m.studentId)))];
      const students =
        studentIds.length > 0 ? await StudentModel.find({ _id: { $in: studentIds } }).lean() : [];
      const studentsById = new Map(students.map((s) => [String(s._id), s]));

      const analysis = calculateExamAnalysis(exam, allMarks, studentsById);

      return res.status(200).json({
        success: true,
        data: {
          exam,
          ...analysis,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Exam analysis lane me error aaya',
        },
      });
    }
  }

  function blockMarksDelete(_req, res) {
    return res.status(405).json({
      success: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Deletion is not allowed. Only correction entries are permitted.',
      },
    });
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
    publishExam,
    notifyStudentResult,
    bulkNotifyResult,
    getResultNotifyHistory,
    createMarksCorrection,
    getMarksLedger,
    getExamAnalysis,
    blockMarksDelete,
  };
}

module.exports = {
  createExamController,
};
