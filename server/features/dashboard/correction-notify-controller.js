const mongoose = require('mongoose');
const { Notice, NOTICE_PRIORITIES } = require('./notice-model');
const { Homework } = require('./homework-model');
const { Notification } = require('./notification-model');
const { Student } = require('../student/student-model');

const MAX_BULK_NOTIFY = 50;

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

function formatDueDate(dateValue) {
  if (!dateValue) return '-';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function buildNoticeWhatsAppMessage({
  parentName,
  title,
  message,
  schoolName = process.env.SCHOOL_NAME || 'School CRM Academy',
}) {
  const safeParent = String(parentName || '').trim() || 'Parent';
  const safeTitle = String(title || '').trim() || 'Notice';
  const safeMessage = String(message || '').trim();
  return `Namaste, ${safeParent} ji,\nSchool Notice: ${safeTitle}\n${safeMessage}\n- ${schoolName}`;
}

function buildHomeworkWhatsAppMessage({
  parentName,
  studentName,
  className,
  subject,
  title,
  dueDate,
  schoolName = process.env.SCHOOL_NAME || 'School CRM Academy',
}) {
  const safeParent = String(parentName || '').trim() || 'Parent';
  const safeStudent = String(studentName || '').trim() || 'Student';
  const safeClass = String(className || '').trim() || '-';
  const safeSubject = String(subject || '').trim() || 'Subject';
  const safeTitle = String(title || '').trim() || 'Homework';
  const safeDue = formatDueDate(dueDate);
  return `Namaste, ${safeParent} ji,\n${safeStudent} (Class ${safeClass}) ko Homework mila hai:\n${safeSubject} - ${safeTitle}, Due Date: ${safeDue}\n- ${schoolName}`;
}

function isValidMobile(mobile) {
  return /^\d{10}$/.test(String(mobile || '').trim());
}

function createCorrectionNotifyController({
  NoticeModel = Notice,
  HomeworkModel = Homework,
  NotificationModel = Notification,
  StudentModel = Student,
} = {}) {
  async function correctNotice(req, res) {
    try {
      const body = req.body || {};
      const refId = body.refId || body.noticeId || body.linkedId || '';
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

      if (!reason) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Reason required for correction');
      }

      if (!refId || !mongoose.Types.ObjectId.isValid(refId)) {
        return sendError(res, 400, 'INVALID_ID', 'Notice ID sahi nahi hai');
      }

      const existing = await NoticeModel.findById(refId);
      if (!existing) {
        return sendError(res, 404, 'NOT_FOUND', 'Original Notice nahi mila');
      }

      const rootId = existing.linkedId || existing._id;

      const title =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim()
          : existing.title;
      const message =
        typeof body.message === 'string' && body.message.trim()
          ? body.message.trim()
          : existing.message;
      const className =
        typeof body.className === 'string' && body.className.trim()
          ? body.className.trim()
          : existing.className;

      let priority = existing.priority;
      if (typeof body.priority === 'string' && body.priority.trim()) {
        if (!NOTICE_PRIORITIES.includes(body.priority.trim())) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Priority Normal ya Important honi chahiye');
        }
        priority = body.priority.trim();
      }

      const correctedBy =
        typeof body.correctedBy === 'string' && body.correctedBy.trim()
          ? body.correctedBy.trim()
          : 'Admin';

      const created = await NoticeModel.create({
        title,
        message,
        className,
        publishDate: existing.publishDate || new Date(),
        priority,
        createdBy: existing.createdBy || 'Admin',
        status: existing.status || 'Active',
        type: 'correction',
        linkedId: rootId,
        reason,
        correctedBy,
        correctedAt: new Date(),
      });

      return res.status(201).json({
        success: true,
        message: 'Notice correction save ho gaya',
        data: created,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Notice correction me error aaya');
    }
  }

  async function correctHomework(req, res) {
    try {
      const body = req.body || {};
      const refId = body.refId || body.homeworkId || body.linkedId || '';
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

      if (!reason) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Reason required for correction');
      }

      if (!refId || !mongoose.Types.ObjectId.isValid(refId)) {
        return sendError(res, 400, 'INVALID_ID', 'Homework ID sahi nahi hai');
      }

      const existing = await HomeworkModel.findById(refId);
      if (!existing) {
        return sendError(res, 404, 'NOT_FOUND', 'Original Homework nahi mila');
      }

      const rootId = existing.linkedId || existing._id;

      const title =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim()
          : existing.title;
      const description =
        typeof body.description === 'string' && body.description.trim()
          ? body.description.trim()
          : existing.description;
      const className =
        typeof body.className === 'string' && body.className.trim()
          ? body.className.trim()
          : existing.className;
      const subject =
        typeof body.subject === 'string' && body.subject.trim()
          ? body.subject.trim()
          : existing.subject;

      let dueDate = existing.dueDate;
      if (body.dueDate) {
        const parsed = new Date(body.dueDate);
        if (Number.isNaN(parsed.getTime())) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Due Date sahi nahi hai');
        }
        dueDate = parsed;
      }

      const attachmentLink =
        typeof body.attachmentLink === 'string'
          ? body.attachmentLink.trim()
          : existing.attachmentLink || '';

      const correctedBy =
        typeof body.correctedBy === 'string' && body.correctedBy.trim()
          ? body.correctedBy.trim()
          : 'Admin';

      const created = await HomeworkModel.create({
        className,
        subject,
        title,
        description,
        dueDate,
        attachmentLink,
        assignedBy: existing.assignedBy || 'Teacher',
        status: existing.status || 'Active',
        type: 'correction',
        linkedId: rootId,
        reason,
        correctedBy,
        correctedAt: new Date(),
      });

      return res.status(201).json({
        success: true,
        message: 'Homework correction save ho gaya',
        data: created,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Homework correction me error aaya');
    }
  }

  async function getCorrectionHistory(req, res) {
    try {
      const refId = typeof req.query.refId === 'string' ? req.query.refId.trim() : '';
      const rawType = typeof req.query.type === 'string' ? req.query.type.trim() : '';

      if (refId) {
        if (!mongoose.Types.ObjectId.isValid(refId)) {
          return sendError(res, 400, 'INVALID_ID', 'Reference ID sahi nahi hai');
        }

        let resolvedType = rawType;
        let doc = null;

        if (rawType === 'Homework') {
          doc = await HomeworkModel.findById(refId);
        } else if (rawType === 'Notice') {
          doc = await NoticeModel.findById(refId);
        } else {
          doc = await NoticeModel.findById(refId);
          if (doc) {
            resolvedType = 'Notice';
          } else {
            doc = await HomeworkModel.findById(refId);
            if (doc) resolvedType = 'Homework';
          }
        }

        if (!doc) {
          return sendError(res, 404, 'NOT_FOUND', 'Record nahi mila');
        }

        const Model = resolvedType === 'Homework' ? HomeworkModel : NoticeModel;
        const rootId = doc.linkedId || doc._id;
        const entries = await Model.find({
          $or: [{ _id: rootId }, { linkedId: rootId }],
        }).sort({ created_at: 1 });

        return res.status(200).json({
          success: true,
          type: resolvedType,
          rootId,
          data: entries,
        });
      }

      // Without refId: return all corrections and their linked originals
      const [noticeCorrections, homeworkCorrections] = await Promise.all([
        rawType === 'Homework'
          ? []
          : NoticeModel.find({ type: 'correction' }).sort({ created_at: -1 }),
        rawType === 'Notice'
          ? []
          : HomeworkModel.find({ type: 'correction' }).sort({ created_at: -1 }),
      ]);

      const noticeRootIds = [
        ...new Set(noticeCorrections.map((c) => String(c.linkedId || '')).filter(Boolean)),
      ];
      const homeworkRootIds = [
        ...new Set(homeworkCorrections.map((c) => String(c.linkedId || '')).filter(Boolean)),
      ];

      const [noticeOriginals, homeworkOriginals] = await Promise.all([
        noticeRootIds.length ? NoticeModel.find({ _id: { $in: noticeRootIds } }) : [],
        homeworkRootIds.length ? HomeworkModel.find({ _id: { $in: homeworkRootIds } }) : [],
      ]);

      const combined = [
        ...noticeOriginals.map((d) => ({ ...d.toObject(), itemType: 'Notice' })),
        ...noticeCorrections.map((d) => ({ ...d.toObject(), itemType: 'Notice' })),
        ...homeworkOriginals.map((d) => ({ ...d.toObject(), itemType: 'Homework' })),
        ...homeworkCorrections.map((d) => ({ ...d.toObject(), itemType: 'Homework' })),
      ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      return res.status(200).json({
        success: true,
        data: combined,
        stats: {
          totalCorrections: noticeCorrections.length + homeworkCorrections.length,
          noticeCorrections: noticeCorrections.length,
          homeworkCorrections: homeworkCorrections.length,
        },
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Correction history load karne me error aaya');
    }
  }

  async function handleNotify({ itemType, Model, req, res }) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return sendError(res, 400, 'INVALID_ID', `${itemType} ID sahi nahi hai`);
      }

      const item = await Model.findById(id);
      if (!item) {
        return sendError(res, 404, 'NOT_FOUND', `${itemType} nahi mila`);
      }

      const body = req.body || {};
      const sentBy =
        typeof body.sentBy === 'string' && body.sentBy.trim() ? body.sentBy.trim() : 'Admin';
      const schoolName =
        typeof body.schoolName === 'string' && body.schoolName.trim()
          ? body.schoolName.trim()
          : process.env.SCHOOL_NAME || 'School CRM Academy';

      const buildMessage = (student) =>
        itemType === 'Notice'
          ? buildNoticeWhatsAppMessage({
              parentName: student.parent_name,
              title: item.title,
              message: item.message,
              schoolName,
            })
          : buildHomeworkWhatsAppMessage({
              parentName: student.parent_name,
              studentName: student.student_name,
              className: student.class_name || item.className,
              subject: item.subject,
              title: item.title,
              dueDate: item.dueDate,
              schoolName,
            });

      // Single Student Notify
      if (body.studentId) {
        if (!mongoose.Types.ObjectId.isValid(body.studentId)) {
          return sendError(res, 400, 'INVALID_ID', 'Student ID sahi nahi hai');
        }

        const student = await StudentModel.findById(body.studentId);
        if (!student) {
          return sendError(res, 404, 'NOT_FOUND', 'Student nahi mila');
        }

        const existingSent = await NotificationModel.findOne({
          type: itemType,
          refId: item._id,
          studentId: student._id,
          status: 'Sent',
        });

        if (existingSent) {
          return sendError(
            res,
            409,
            'DUPLICATE_NOTIFICATION',
            'Notification pehle hi bheja gaya hai'
          );
        }

        const messageText = buildMessage(student);
        const mobileValid = isValidMobile(student.mobile);
        const status = mobileValid ? 'Sent' : 'Failed';

        console.log(
          `[WhatsApp Mock] [${itemType}] To: ${student.mobile || 'N/A'} | Status: ${status} | Msg: ${messageText}`
        );

        const saved = await NotificationModel.create({
          type: itemType,
          refId: item._id,
          studentId: student._id,
          message: messageText,
          channel: 'WhatsApp',
          status,
          sentAt: new Date(),
          sentBy,
        });

        return res.status(201).json({
          success: true,
          message: status === 'Sent' ? 'Notify kar diya' : 'Mobile number galat hai, Notification Failed mark hua',
          data: saved,
        });
      }

      // Bulk Notify
      let targetStudents = [];
      if (Array.isArray(body.studentIds)) {
        const uniqueIds = [...new Set(body.studentIds.map((s) => String(s).trim()).filter(Boolean))];
        if (uniqueIds.length === 0) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Kam se kam 1 Student select karo');
        }
        if (uniqueIds.length > MAX_BULK_NOTIFY) {
          return sendError(
            res,
            400,
            'BULK_LIMIT_EXCEEDED',
            `Bulk notification me ek saath ${MAX_BULK_NOTIFY} se zyada student nahi bhej sakte`
          );
        }
        const invalidId = uniqueIds.find((sid) => !mongoose.Types.ObjectId.isValid(sid));
        if (invalidId) {
          return sendError(res, 400, 'INVALID_ID', 'Student ID list me galat ID hai');
        }
        targetStudents = await StudentModel.find({ _id: { $in: uniqueIds } });
      } else {
        // Auto-select active students for item's className (capped at MAX_BULK_NOTIFY)
        const studentFilter = { status: 'active' };
        if (item.className && item.className.toLowerCase() !== 'all') {
          studentFilter.class_name = {
            $regex: new RegExp(`^${escapeRegex(item.className.trim())}$`, 'i'),
          };
        }

        const alreadySentIds = await NotificationModel.find({
          type: itemType,
          refId: item._id,
          status: 'Sent',
        }).distinct('studentId');

        const allMatchingCount = await StudentModel.countDocuments(studentFilter);
        if (allMatchingCount === 0) {
          return sendError(res, 404, 'NOT_FOUND', 'Is class me koi active student nahi mila');
        }

        targetStudents = await StudentModel.find({
          ...studentFilter,
          _id: { $nin: alreadySentIds },
        })
          .sort({ created_at: 1 })
          .limit(MAX_BULK_NOTIFY);

        if (targetStudents.length === 0) {
          return sendError(
            res,
            409,
            'DUPLICATE_NOTIFICATION',
            'Notification pehle hi bheja gaya hai'
          );
        }
      }

      const existingSentDocs = await NotificationModel.find({
        type: itemType,
        refId: item._id,
        studentId: { $in: targetStudents.map((s) => s._id) },
        status: 'Sent',
      });
      const alreadySentSet = new Set(existingSentDocs.map((d) => String(d.studentId)));

      let sentCount = 0;
      let failedCount = 0;
      let skippedCount = 0;
      const createdNotifications = [];

      for (const student of targetStudents) {
        if (alreadySentSet.has(String(student._id))) {
          skippedCount += 1;
          continue;
        }
        if (createdNotifications.length >= MAX_BULK_NOTIFY) {
          break;
        }

        const messageText = buildMessage(student);
        const status = isValidMobile(student.mobile) ? 'Sent' : 'Failed';

        console.log(
          `[WhatsApp Mock] [${itemType} Bulk] To: ${student.mobile || 'N/A'} | Status: ${status}`
        );

        const saved = await NotificationModel.create({
          type: itemType,
          refId: item._id,
          studentId: student._id,
          message: messageText,
          channel: 'WhatsApp',
          status,
          sentAt: new Date(),
          sentBy,
        });

        createdNotifications.push(saved);
        if (status === 'Sent') {
          sentCount += 1;
        } else {
          failedCount += 1;
        }
      }

      if (createdNotifications.length === 0 && skippedCount > 0) {
        return sendError(
          res,
          409,
          'DUPLICATE_NOTIFICATION',
          'Notification pehle hi bheja gaya hai'
        );
      }

      return res.status(201).json({
        success: true,
        message: `${sentCount} parents ko Notify kar diya`,
        data: {
          sentCount,
          failedCount,
          skippedCount,
          notifications: createdNotifications,
        },
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Notification bhejne me error aaya');
    }
  }

  async function notifyNotice(req, res) {
    return handleNotify({ itemType: 'Notice', Model: NoticeModel, req, res });
  }

  async function notifyHomework(req, res) {
    return handleNotify({ itemType: 'Homework', Model: HomeworkModel, req, res });
  }

  async function getNotificationHistory(req, res) {
    try {
      const rawType = typeof req.query.type === 'string' ? req.query.type.trim() : '';
      const rawRefId = typeof req.query.refId === 'string' ? req.query.refId.trim() : '';

      const filter = {};
      if (rawType === 'Notice' || rawType === 'Homework') {
        filter.type = rawType;
      }
      if (rawRefId) {
        if (!mongoose.Types.ObjectId.isValid(rawRefId)) {
          return sendError(res, 400, 'INVALID_ID', 'Reference ID sahi nahi hai');
        }
        filter.refId = rawRefId;
      }

      const [notifications, noticeCorrections, homeworkCorrections, activeNotices, activeHomeworks, sentRefIds] =
        await Promise.all([
          NotificationModel.find(filter)
            .populate('studentId', 'student_name parent_name class_name section mobile admission_no')
            .sort({ sentAt: -1, created_at: -1 })
            .limit(200),
          NoticeModel.countDocuments({ type: 'correction' }),
          HomeworkModel.countDocuments({ type: 'correction' }),
          NoticeModel.find({ status: 'Active' }, { _id: 1, linkedId: 1, type: 1 }),
          HomeworkModel.find({ status: 'Active' }, { _id: 1, linkedId: 1, type: 1 }),
          NotificationModel.find({ status: 'Sent' }).distinct('refId'),
        ]);

      const sentRefSet = new Set(sentRefIds.map((id) => String(id)));

      const filterLatest = (docs) => {
        const superseded = new Set(
          docs.filter((d) => d.type === 'correction' && d.linkedId).map((d) => String(d.linkedId))
        );
        return docs.filter((d) => !superseded.has(String(d._id)));
      };

      const latestNotices = filterLatest(activeNotices);
      const latestHomeworks = filterLatest(activeHomeworks);
      const pendingNotify =
        latestNotices.filter((n) => !sentRefSet.has(String(n._id))).length +
        latestHomeworks.filter((h) => !sentRefSet.has(String(h._id))).length;

      return res.status(200).json({
        success: true,
        data: notifications,
        stats: {
          totalCorrections: noticeCorrections + homeworkCorrections,
          totalNotifications: notifications.filter((n) => n.status === 'Sent').length,
          pendingNotify,
        },
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Notification history load karne me error aaya');
    }
  }

  async function getNotifyStudents(req, res) {
    try {
      const rawClass = typeof req.query.className === 'string' ? req.query.className.trim() : '';
      const filter = { status: 'active' };
      if (rawClass && rawClass.toLowerCase() !== 'all') {
        filter.class_name = { $regex: new RegExp(`^${escapeRegex(rawClass)}$`, 'i') };
      }

      const students = await StudentModel.find(filter, {
        _id: 1,
        student_name: 1,
        parent_name: 1,
        class_name: 1,
        section: 1,
        admission_no: 1,
      }).sort({ student_name: 1 });

      return res.status(200).json({
        success: true,
        data: students,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Students load karne me error aaya');
    }
  }

  return {
    correctNotice,
    correctHomework,
    getCorrectionHistory,
    notifyNotice,
    notifyHomework,
    getNotificationHistory,
    getNotifyStudents,
  };
}

module.exports = {
  createCorrectionNotifyController,
  buildNoticeWhatsAppMessage,
  buildHomeworkWhatsAppMessage,
  MAX_BULK_NOTIFY,
};
