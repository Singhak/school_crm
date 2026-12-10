const { Student } = require('./student-model');
const { Admission } = require('../admission/admission-model');
const { validateStudentQuery, validateStudentUpdate } = require('./student-validator');

function createStudentController({
  StudentModel = Student,
  AdmissionModel = Admission,
} = {}) {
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

  async function getStudentById(req, res) {
    try {
      const { id } = req.params;
      const student = await StudentModel.findById(id);

      if (!student) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Student nahi mila',
          },
        });
      }

      let admission = null;
      if (AdmissionModel) {
        if (student.admissionId && typeof AdmissionModel.findById === 'function') {
          admission = await AdmissionModel.findById(student.admissionId);
        }
        if (!admission && typeof AdmissionModel.findOne === 'function') {
          admission = await AdmissionModel.findOne({ studentId: student._id || id });
        }
      }

      return res.status(200).json({
        success: true,
        data: {
          student,
          admission,
        },
        message: 'Student detail',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Student ID sahi nahi hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Student detail lane me error aaya',
        },
      });
    }
  }

  async function updateStudent(req, res) {
    try {
      const { id } = req.params;
      const { valid, errors, sanitized } = validateStudentUpdate(req.body || {});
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

      const updated = await StudentModel.findByIdAndUpdate(
        id,
        { $set: sanitized },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Student nahi mila',
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Student update ho gaya',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Student ID sahi nahi hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Student update karne me error aaya',
        },
      });
    }
  }

  return {
    listStudents,
    getStudentById,
    updateStudent,
  };
}

module.exports = { createStudentController };
