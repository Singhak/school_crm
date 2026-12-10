const { Admission } = require('./admission-model');
const { Student } = require('../student/student-model');
const { Enquiry } = require('../enquiry/enquiry-model');
const { AuditLog } = require('../enquiry/audit-log-model');
const { validateAdmissionInput } = require('./admission-validator');

const LOST_STATUSES = ['lost', 'rejected', 'not_interested'];

async function generateAdmissionNo(AdmissionModel, admissionDate) {
  const year = new Date(admissionDate || Date.now()).getFullYear();
  const prefix = `ADM-${year}-`;
  const regex = new RegExp(`^${prefix}(\\d+)$`);

  const existing = await AdmissionModel.find({
    admission_no: new RegExp(`^${prefix}`),
  }).sort({ admission_no: -1 });

  let maxSeq = 0;
  for (const doc of existing) {
    const match = regex.exec(String(doc.admission_no || ''));
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (!Number.isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  return `${prefix}${nextSeq}`;
}

function createAdmissionController({
  AdmissionModel = Admission,
  StudentModel = Student,
  EnquiryModel = Enquiry,
  AuditLogModel = AuditLog,
} = {}) {
  async function convertFromEnquiry(req, res) {
    try {
      const { enquiryId } = req.params;
      const enquiry = await EnquiryModel.findById(enquiryId);

      if (!enquiry) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Enquiry nahi mili',
          },
        });
      }

      const currentStatus = String(enquiry.status || '').toLowerCase();
      if (LOST_STATUSES.includes(currentStatus)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'ENQUIRY_LOST',
            message: 'Lost enquiry se Admission nahi hoga',
          },
        });
      }

      const existingAdmission = await AdmissionModel.findOne({ enquiryId: enquiry._id || enquiryId });
      if (currentStatus === 'admitted' || existingAdmission) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'ALREADY_ADMITTED',
            message: 'Is enquiry ka Admission pehle hi ho chuka hai',
          },
        });
      }

      const { valid, errors, sanitized } = validateAdmissionInput(req.body, enquiry);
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

      const admissionNo = await generateAdmissionNo(AdmissionModel, sanitized.admission_date);

      const student = await StudentModel.create({
        admission_no: admissionNo,
        enquiryId: enquiry._id || enquiryId,
        student_name: sanitized.student_name,
        dob: sanitized.dob,
        gender: sanitized.gender,
        mobile: sanitized.mobile,
        parent_name: sanitized.parent_name,
        guardian_name: sanitized.guardian_name,
        address: sanitized.address,
        class_name: sanitized.class_name,
        section: sanitized.section,
        roll_no: sanitized.roll_no,
        category: sanitized.category,
        blood_group: sanitized.blood_group,
        status: 'active',
      });

      const admission = await AdmissionModel.create({
        admission_no: admissionNo,
        enquiryId: enquiry._id || enquiryId,
        studentId: student._id || student.id,
        class_name: sanitized.class_name,
        section: sanitized.section,
        roll_no: sanitized.roll_no,
        admission_date: sanitized.admission_date,
        fee_plan: sanitized.fee_plan,
        status: 'active',
      });

      if (typeof StudentModel.findByIdAndUpdate === 'function') {
        await StudentModel.findByIdAndUpdate(student._id || student.id, {
          $set: { admissionId: admission._id || admission.id },
        });
        student.admissionId = admission._id || admission.id;
      }

      const updatedEnquiry = await EnquiryModel.findByIdAndUpdate(
        enquiry._id || enquiryId,
        { $set: { status: 'admitted' } },
        { new: true, runValidators: true }
      );

      const userId = req.user && req.user.id ? String(req.user.id) : 'system';
      await AuditLogModel.create({
        user_id: userId,
        action: 'enquiry_converted',
        table_name: 'enquiries',
        record_id: String(enquiry._id || enquiryId),
      });
      await AuditLogModel.create({
        user_id: userId,
        action: 'student_created',
        table_name: 'students',
        record_id: String(student._id || student.id),
      });

      return res.status(201).json({
        success: true,
        data: {
          admission,
          student,
          enquiry: updatedEnquiry,
        },
        message: 'Admission save ho gaya',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Enquiry ID sahi nahi hai',
          },
        });
      }
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_ADMISSION',
            message: 'Duplicate Admission No ya Enquiry pehle se admitted hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Admission save karne me error aaya',
        },
      });
    }
  }

  async function getAdmissionById(req, res) {
    try {
      const { id } = req.params;
      let query = AdmissionModel.findById(id);
      if (query && typeof query.populate === 'function') {
        query = query.populate('enquiryId').populate('studentId');
      }
      const admission = await query;

      if (!admission) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Admission nahi mila',
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: admission,
        message: 'Admission detail',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Admission ID sahi nahi hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Admission detail lane me error aaya',
        },
      });
    }
  }

  async function getAdmissionSlip(req, res) {
    try {
      const { id } = req.params;
      let query = AdmissionModel.findById(id);
      if (query && typeof query.populate === 'function') {
        query = query.populate('studentId');
      }
      const admission = await query;

      if (!admission) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Admission nahi mila',
          },
        });
      }

      let student =
        admission.studentId && typeof admission.studentId === 'object' && admission.studentId.student_name
          ? admission.studentId
          : null;

      if (!student && admission.studentId && StudentModel && typeof StudentModel.findById === 'function') {
        student = await StudentModel.findById(admission.studentId);
      }

      const slipData = {
        school_name: process.env.SCHOOL_NAME || 'School CRM Academy',
        admission_id: admission._id,
        student_id: (student && student._id) || admission.studentId,
        admission_no: admission.admission_no,
        admission_date: admission.admission_date,
        student_name: (student && student.student_name) || '',
        parent_name: (student && student.parent_name) || '',
        mobile: (student && student.mobile) || '',
        address: (student && student.address) || '',
        class_name: (student && student.class_name) || admission.class_name,
        section: (student && student.section) || admission.section,
        roll_no: (student && student.roll_no) || admission.roll_no || '',
        fee_plan: admission.fee_plan || '',
        status: admission.status,
      };

      return res.status(200).json({
        success: true,
        data: slipData,
        message: 'Admission slip data',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Admission ID sahi nahi hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Admission slip lane me error aaya',
        },
      });
    }
  }

  return {
    convertFromEnquiry,
    getAdmissionById,
    getAdmissionSlip,
  };
}

module.exports = {
  createAdmissionController,
  generateAdmissionNo,
};
