const { Exam } = require('./exam-model');
const { validateExamInput } = require('./exam-validator');

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createExamController({ ExamModel = Exam } = {}) {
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

  return {
    createExam,
    listExams,
    getExamById,
    updateExam,
  };
}

module.exports = {
  createExamController,
};
