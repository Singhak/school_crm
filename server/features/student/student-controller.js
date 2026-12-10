const { Student } = require('./student-model');
const { validateStudentQuery } = require('./student-validator');

function createStudentController({ StudentModel = Student } = {}) {
  async function listStudents(req, res) {
    try {
      const { valid, errors, sanitized } = validateStudentQuery(req.query || {});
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

      const { search, class_name, section, status } = sanitized;
      const filter = {};

      if (class_name) {
        filter.class_name = class_name;
      }
      if (section) {
        filter.section = section;
      }
      if (status) {
        filter.status = status;
      }

      if (search) {
        const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [
          { student_name: regex },
          { admission_no: regex },
          { mobile: regex },
          { parent_name: regex },
          { class_name: regex },
          { section: regex },
        ];
      }

      const students = await StudentModel.find(filter).sort({ created_at: -1 });

      return res.status(200).json({
        success: true,
        data: students,
        message: 'Student list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Student list lane me error aaya',
        },
      });
    }
  }

  return {
    listStudents,
  };
}

module.exports = { createStudentController };
