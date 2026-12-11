const mongoose = require('mongoose');
const { Notification, NOTIFICATION_TYPES, NOTIFICATION_CHANNELS } = require('./notification-model');
const { FcmToken } = require('./fcm-token-model');
const { User } = require('./user-model');
const { Student } = require('../student/student-model');
const { TeacherAssign } = require('../teachers/teacher-assign-model');
const { Teacher } = require('../teachers/teacher-model');
const firebaseAdmin = require('../../services/firebaseAdmin');
const {
  isTeacherRole,
  getTeacherAssignments,
  isClassAssigned,
  sendScopeForbidden,
} = require('../../middlewares/teacher-scope');
const { parsePaginationQuery, buildPaginationMeta } = require('../../utils/pagination');

const MAX_BULK_NOTIFY = 50;

const WABA_TEMPLATES = {
  FeesReminder: {
    name: 'fees_reminder_v1',
    format: ({ parentName = 'Parent', studentName = 'Student', className = '-', amount = '0', dueDate = '-', schoolName = 'School CRM' }) =>
      `Hello ${parentName},\nFee of Rs ${amount} for ${studentName} (Class ${className}) is pending. Due Date: ${dueDate}.\nPlease pay at school or contact us.\n- ${schoolName}`,
  },
  'Fees Reminder': {
    name: 'fees_reminder_v1',
    format: ({ parentName = 'Parent', studentName = 'Student', className = '-', amount = '0', dueDate = '-', schoolName = 'School CRM' }) =>
      `Hello ${parentName},\nFee of Rs ${amount} for ${studentName} (Class ${className}) is pending. Due Date: ${dueDate}.\nPlease pay at school or contact us.\n- ${schoolName}`,
  },
  Absent: {
    name: 'absent_alert_v1',
    format: ({ parentName = 'Parent', studentName = 'Student', className = '-', date = 'today', schoolName = 'School CRM' }) =>
      `Hello ${parentName},\n${studentName} (Class ${className}) was marked absent on ${date}. Please contact the school if needed.\n- ${schoolName}`,
  },
  Result: {
    name: 'result_published_v1',
    format: ({ parentName = 'Parent', studentName = 'Student', className = '-', examName = 'Exam', schoolName = 'School CRM' }) =>
      `Hello ${parentName},\nResults for ${examName} for ${studentName} (Class ${className}) have been published.\n- ${schoolName}`,
  },
  Homework: {
    name: 'homework_assigned_v1',
    format: ({ parentName = 'Parent', studentName = 'Student', className = '-', subject = 'Subject', title = 'Homework', dueDate = '-', schoolName = 'School CRM' }) =>
      `Hello ${parentName},\n${studentName} (Class ${className}) has been assigned homework: ${subject} - ${title}, Due Date: ${dueDate}.\n- ${schoolName}`,
  },
  Notice: {
    name: 'school_notice_v1',
    format: ({ parentName = 'Parent', title = 'Notice', message = '', schoolName = 'School CRM' }) =>
      `Hello ${parentName},\nSchool Notice: ${title}\n${message}\n- ${schoolName}`,
  },
};

function getTodayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function sendError(res, status, code, message) {
  return res.status(status).json({
    success: false,
    message,
    error: { code, message },
  });
}

function normalizeType(rawType) {
  if (!rawType) return 'General';
  const trimmed = String(rawType).trim();
  if (trimmed === 'Fees Reminder') return 'FeesReminder';
  return trimmed;
}

function createNotificationController({
  NotificationModel = Notification,
  FcmTokenModel = FcmToken,
  UserModel = User,
  StudentModel = Student,
  TeacherAssignModel = TeacherAssign,
  TeacherModel = Teacher,
  fcmSender = null,
} = {}) {
  async function resolveUserFcmTokens({ userId, studentId }) {
    let targetUserId = userId && mongoose.Types.ObjectId.isValid(userId) ? userId : null;
    let mobile = '';

    if (!targetUserId && studentId && mongoose.Types.ObjectId.isValid(studentId)) {
      const student = await StudentModel.findById(studentId).select('mobile').lean();
      if (student && student.mobile) {
        mobile = String(student.mobile).trim();
        const parentUser = await UserModel.findOne({ mobile }).select('_id fcmTokens').lean();
        if (parentUser) {
          targetUserId = parentUser._id;
        }
      }
    }

    const tokensSet = new Set();
    if (targetUserId) {
      const userDoc = await UserModel.findById(targetUserId).select('fcmTokens mobile').lean();
      if (userDoc) {
        if (!mobile && userDoc.mobile) mobile = String(userDoc.mobile).trim();
        if (Array.isArray(userDoc.fcmTokens)) {
          userDoc.fcmTokens.forEach((t) => {
            if (t && typeof t === 'string') tokensSet.add(t.trim());
          });
        }
      }
      const fcmDocs = await FcmTokenModel.find({ userId: targetUserId }).select('token').lean();
      fcmDocs.forEach((d) => {
        if (d && d.token) tokensSet.add(String(d.token).trim());
      });
    }

    return { targetUserId, mobile, tokens: Array.from(tokensSet).filter(Boolean) };
  }

  async function dispatchFcmWithFallback(req, { userId, studentId, title, message, type, refId, schoolId, sentBy }) {
    const sender =
      fcmSender ||
      (req.app && req.app.locals && req.app.locals.fcmSender) ||
      firebaseAdmin.sendFcmMessage;

    const { targetUserId, mobile, tokens } = await resolveUserFcmTokens({ userId, studentId });

    let fcmDelivered = false;
    if (tokens.length > 0) {
      for (const token of tokens) {
        try {
          await sender({
            token,
            title: title || 'School CRM',
            body: message,
            data: { type, refId: refId ? String(refId) : '' },
          });
          fcmDelivered = true;
        } catch {
          // Try remaining tokens or fall back to WhatsApp
        }
      }
    }

    if (fcmDelivered) {
      return NotificationModel.create({
        type,
        refId,
        schoolId,
        studentId: studentId || null,
        userId: targetUserId,
        title,
        message,
        mobile,
        channel: 'FCM',
        status: 'Sent',
        sentAt: new Date(),
        sentBy,
      });
    }

    // WhatsApp Fallback when FCM fails or no FCM token is available
    console.log(`[WABA FALLBACK] To: ${mobile || 'N/A'} | Type: ${type} | Message: ${message}`);
    return NotificationModel.create({
      type,
      refId,
      schoolId,
      studentId: studentId || null,
      userId: targetUserId,
      title,
      message,
      mobile,
      channel: 'WhatsApp',
      status: 'Sent',
      sentAt: new Date(),
      sentBy,
    });
  }
  async function findDuplicateToday({ type, studentId }) {
    if (!studentId || !mongoose.Types.ObjectId.isValid(studentId)) return null;
    const { start, end } = getTodayRange();
    const typeCandidates =
      type === 'FeesReminder' || type === 'Fees Reminder'
        ? ['FeesReminder', 'Fees Reminder']
        : [type];

    return NotificationModel.findOne({
      type: { $in: typeCandidates },
      studentId,
      status: { $ne: 'Failed' },
      sentAt: { $gte: start, $lte: end },
    }).lean();
  }

  async function getNotifications(req, res) {
    try {
      const { userId, studentId, channel, status, type, schoolId } = req.query;
      const filter = {};

      if (userId && mongoose.Types.ObjectId.isValid(userId)) {
        filter.userId = userId;
      }
      if (studentId && mongoose.Types.ObjectId.isValid(studentId)) {
        filter.studentId = studentId;
      }
      if (schoolId && mongoose.Types.ObjectId.isValid(schoolId)) {
        filter.schoolId = schoolId;
      }
      if (channel && NOTIFICATION_CHANNELS.includes(channel)) {
        filter.channel = channel;
      }
      if (status) {
        filter.status = status;
      }
      if (type) {
        filter.type = type;
      }

      const { isPaginated, page, limit: parsedLimit, skip } = parsePaginationQuery(req.query, {
        defaultLimit: 20,
        maxLimit: 200,
      });
      const effectiveLimit = isPaginated ? parsedLimit : 100;

      const [total, allForStats, notifications] = await Promise.all([
        NotificationModel.countDocuments(filter),
        NotificationModel.find(filter).select('channel status').lean(),
        NotificationModel.find(filter)
          .populate('studentId', 'student_name parent_name class_name mobile')
          .populate('userId', 'name mobile role')
          .sort({ sentAt: -1, created_at: -1 })
          .skip(isPaginated ? skip : 0)
          .limit(effectiveLimit)
          .lean(),
      ]);

      const unreadCount = allForStats.filter((n) => n.status !== 'Read').length;
      const stats = {
        total: allForStats.length,
        unread: unreadCount,
        whatsappSent: allForStats.filter(
          (n) => n.channel === 'WhatsApp' && n.status === 'Sent'
        ).length,
        inAppCount: allForStats.filter((n) => n.channel === 'InApp').length,
        smsCount: allForStats.filter((n) => n.channel === 'SMS').length,
        readCount: allForStats.filter((n) => n.status === 'Read').length,
        failedCount: allForStats.filter((n) => n.status === 'Failed').length,
      };
      const pagination = buildPaginationMeta({
        page,
        limit: effectiveLimit,
        total,
        isPaginated,
      });

      return res.json({
        success: true,
        data: notifications,
        unreadCount,
        stats,
        pagination,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to load notifications.');
    }
  }

  async function markRead(req, res) {
    try {
      const body = req.body || {};
      const singleId = body.notificationId || body.id;
      const ids = Array.isArray(body.ids) ? body.ids : [];
      const markAll = Boolean(body.markAll);
      const userId = body.userId || (req.user && req.user.userId);

      const now = new Date();
      let filter = null;

      if (singleId) {
        if (!mongoose.Types.ObjectId.isValid(singleId)) {
          return sendError(res, 400, 'INVALID_ID', 'Invalid notification ID.');
        }
        filter = { _id: singleId };
      } else if (ids.length > 0) {
        const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
        if (validIds.length === 0) {
          return sendError(res, 400, 'INVALID_ID', 'No valid notification IDs provided.');
        }
        filter = { _id: { $in: validIds } };
      } else if (markAll) {
        filter = { status: { $ne: 'Read' } };
        if (userId && mongoose.Types.ObjectId.isValid(userId)) {
          filter.userId = userId;
        }
      } else {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Notification ID or markAll is required.');
      }

      const result = await NotificationModel.updateMany(filter, {
        $set: { status: 'Read', readAt: now },
      });

      const unreadFilter = { status: { $ne: 'Read' } };
      if (userId && mongoose.Types.ObjectId.isValid(userId)) {
        unreadFilter.userId = userId;
      }
      const unreadCount = await NotificationModel.countDocuments(unreadFilter);

      return res.json({
        success: true,
        message: 'Notification marked as read.',
        data: {
          updatedCount: result.modifiedCount || 0,
          unreadCount,
        },
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to update notification.');
    }
  }

  async function sendNotification(req, res) {
    try {
      const body = req.body || {};
      const type = normalizeType(body.type || 'General');
      const channel = NOTIFICATION_CHANNELS.includes(body.channel) ? body.channel : 'InApp';
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      const refId = body.refId && mongoose.Types.ObjectId.isValid(body.refId) ? body.refId : null;
      const schoolId =
        body.schoolId && mongoose.Types.ObjectId.isValid(body.schoolId)
          ? body.schoolId
          : req.user && req.user.schoolId
            ? req.user.schoolId
            : null;
      const sentBy =
        body.sentBy || (req.user && (req.user.name || req.user.role)) || 'Admin';

      if (!NOTIFICATION_TYPES.includes(type)) {
        return sendError(res, 400, 'INVALID_TYPE', 'Invalid notification type.');
      }
      if (!message) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Notification message is required.');
      }

      const studentIds = Array.isArray(body.studentIds)
        ? body.studentIds
        : body.studentId
          ? [body.studentId]
          : [];
      const targetClass =
        typeof body.className === 'string'
          ? body.className.trim()
          : typeof body.targetClass === 'string'
            ? body.targetClass.trim()
            : '';

      if (isTeacherRole(req)) {
        const { assignments } = await getTeacherAssignments(req, {
          TeacherAssignModel,
          TeacherModel,
        });

        if (targetClass && !isClassAssigned(assignments, targetClass)) {
          return sendScopeForbidden(
            res,
            'You can only send notification to your assigned classes.'
          );
        }

        if (studentIds.length > 0) {
          const validStudentIds = studentIds.filter((id) =>
            mongoose.Types.ObjectId.isValid(String(id))
          );
          if (validStudentIds.length > 0) {
            const students = await StudentModel.find({
              _id: { $in: validStudentIds },
            })
              .select('class_name section')
              .lean();
            const hasUnassigned =
              students.length === 0 ||
              students.some(
                (stu) => !isClassAssigned(assignments, stu.class_name, stu.section)
              );
            if (hasUnassigned) {
              return sendScopeForbidden(
                res,
                'You can only send notification to your assigned classes.'
              );
            }
          }
        } else if (!targetClass) {
          return sendScopeForbidden(
            res,
            'You can only send notification to your assigned classes.'
          );
        }
      }

      if (studentIds.length > MAX_BULK_NOTIFY) {
        return sendError(
          res,
          400,
          'BULK_LIMIT_EXCEEDED',
          'Cannot send more than 50 notifications at once.'
        );
      }

      // User-targeted or general notification without studentIds
      if (studentIds.length === 0) {
        const userId =
          body.userId && mongoose.Types.ObjectId.isValid(body.userId)
            ? body.userId
            : req.user && mongoose.Types.ObjectId.isValid(req.user.id || req.user.userId)
              ? req.user.id || req.user.userId
              : null;

        const doc =
          channel === 'FCM'
            ? await dispatchFcmWithFallback(req, {
                userId,
                studentId: null,
                title,
                message,
                type,
                refId,
                schoolId,
                sentBy,
              })
            : await NotificationModel.create({
                type,
                refId,
                schoolId,
                studentId: null,
                userId,
                title,
                message,
                channel,
                status: 'Sent',
                sentAt: new Date(),
                sentBy,
              });

        return res.status(201).json({
          success: true,
          message: 'Notification sent successfully.',
          data: doc,
        });
      }

      const created = [];
      const skipped = [];

      for (const sid of studentIds) {
        if (!mongoose.Types.ObjectId.isValid(sid)) {
          skipped.push({ studentId: sid, reason: 'Invalid student ID.' });
          continue;
        }

        const existing = await findDuplicateToday({ type, studentId: sid });
        if (existing) {
          if (studentIds.length === 1) {
            return sendError(
              res,
              409,
              'DUPLICATE_NOTIFICATION',
              'Notification has already been sent.'
            );
          }
          skipped.push({ studentId: sid, reason: 'Notification has already been sent.' });
          continue;
        }

        const targetUserId =
          body.userId && mongoose.Types.ObjectId.isValid(body.userId) ? body.userId : null;

        const doc =
          channel === 'FCM'
            ? await dispatchFcmWithFallback(req, {
                userId: targetUserId,
                studentId: sid,
                title,
                message,
                type,
                refId,
                schoolId,
                sentBy,
              })
            : await NotificationModel.create({
                type,
                refId,
                schoolId,
                studentId: sid,
                userId: targetUserId,
                title,
                message,
                channel,
                status: 'Sent',
                sentAt: new Date(),
                sentBy,
              });
        created.push(doc);
      }

      if (created.length === 0 && skipped.length > 0) {
        return sendError(res, 409, 'DUPLICATE_NOTIFICATION', 'Notification has already been sent.');
      }

      return res.status(201).json({
        success: true,
        message: 'Notification sent successfully.',
        data: studentIds.length === 1 ? created[0] : created,
        summary: {
          sentCount: created.length,
          skippedCount: skipped.length,
          skipped,
        },
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to send notification.');
    }
  }

  async function sendWhatsApp(req, res) {
    try {
      const body = req.body || {};
      const type = normalizeType(body.type || 'FeesReminder');
      const template = WABA_TEMPLATES[type];

      if (!template) {
        return sendError(
          res,
          400,
          'INVALID_TEMPLATE',
          'Approved WhatsApp template not found for this notification type.'
        );
      }

      const schoolId =
        body.schoolId && mongoose.Types.ObjectId.isValid(body.schoolId)
          ? body.schoolId
          : req.user && req.user.schoolId
            ? req.user.schoolId
            : null;
      const refId = body.refId && mongoose.Types.ObjectId.isValid(body.refId) ? body.refId : null;
      const sentBy =
        body.sentBy || (req.user && (req.user.name || req.user.role)) || 'Admin';
      const simulateWhatsAppFail = Boolean(body.simulateWhatsAppFail);

      const studentIds = Array.isArray(body.studentIds)
        ? body.studentIds
        : body.studentId
          ? [body.studentId]
          : [];
      const targetClass =
        typeof body.className === 'string'
          ? body.className.trim()
          : typeof body.targetClass === 'string'
            ? body.targetClass.trim()
            : '';

      if (isTeacherRole(req)) {
        const { assignments } = await getTeacherAssignments(req, {
          TeacherAssignModel,
          TeacherModel,
        });

        if (targetClass && !isClassAssigned(assignments, targetClass)) {
          return sendScopeForbidden(
            res,
            'You can only send notification to your assigned classes.'
          );
        }

        if (studentIds.length > 0) {
          const validStudentIds = studentIds.filter((id) =>
            mongoose.Types.ObjectId.isValid(String(id))
          );
          if (validStudentIds.length > 0) {
            const students = await StudentModel.find({
              _id: { $in: validStudentIds },
            })
              .select('class_name section')
              .lean();
            const hasUnassigned =
              students.length === 0 ||
              students.some(
                (stu) => !isClassAssigned(assignments, stu.class_name, stu.section)
              );
            if (hasUnassigned) {
              return sendScopeForbidden(
                res,
                'You can only send notification to your assigned classes.'
              );
            }
          }
        } else if (!targetClass) {
          return sendScopeForbidden(
            res,
            'You can only send notification to your assigned classes.'
          );
        }
      }

      if (studentIds.length > MAX_BULK_NOTIFY) {
        return sendError(
          res,
          400,
          'BULK_LIMIT_EXCEEDED',
          'Cannot send more than 50 notifications at once.'
        );
      }

      if (studentIds.length === 0) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Please select at least one student.');
      }

      const created = [];
      const smsFallbacks = [];
      const skipped = [];

      for (const sid of studentIds) {
        if (!mongoose.Types.ObjectId.isValid(sid)) {
          skipped.push({ studentId: sid, reason: 'Invalid student ID.' });
          continue;
        }

        const existing = await findDuplicateToday({ type, studentId: sid });
        if (existing) {
          if (studentIds.length === 1) {
            return sendError(
              res,
              409,
              'DUPLICATE_NOTIFICATION',
              'Notification has already been sent.'
            );
          }
          skipped.push({ studentId: sid, reason: 'Notification has already been sent.' });
          continue;
        }

        const student = await StudentModel.findById(sid).lean();
        const parentName =
          (student && student.parent_name) || body.parentName || 'Parent';
        const studentName =
          (student && student.student_name) || body.studentName || 'Student';
        const className =
          (student && student.class_name) || body.className || '-';
        const mobile =
          (student && student.mobile) || body.mobile || '';

        const formattedMessage =
          typeof body.message === 'string' && body.message.trim()
            ? body.message.trim()
            : template.format({
                parentName,
                studentName,
                className,
                amount: body.amount || '0',
                dueDate: body.dueDate || '-',
                date: body.date || new Date().toLocaleDateString('en-IN'),
                examName: body.examName || 'Exam',
                subject: body.subject || 'Subject',
                title: body.title || type,
                message: body.customMessage || '',
                schoolName: body.schoolName || process.env.SCHOOL_NAME || 'School CRM',
              });

        const hasValidMobile = /^\d{10}$/.test(String(mobile).trim());
        const whatsappFailed = simulateWhatsAppFail || !hasValidMobile;

        if (whatsappFailed) {
          // Log failed WhatsApp attempt
          await NotificationModel.create({
            type,
            refId,
            schoolId,
            studentId: sid,
            userId:
              body.userId && mongoose.Types.ObjectId.isValid(body.userId) ? body.userId : null,
            message: formattedMessage,
            mobile: String(mobile || ''),
            templateName: template.name,
            channel: 'WhatsApp',
            status: 'Failed',
            sentAt: new Date(),
            sentBy,
          });

          // SMS Fallback (MVP: Log + DB Save)
          console.log(
            `[SMS FALLBACK MVP] To: ${mobile || 'N/A'} | Type: ${type} | Message: ${formattedMessage}`
          );
          const smsDoc = await NotificationModel.create({
            type,
            refId,
            schoolId,
            studentId: sid,
            userId:
              body.userId && mongoose.Types.ObjectId.isValid(body.userId) ? body.userId : null,
            message: formattedMessage,
            mobile: String(mobile || ''),
            templateName: template.name,
            channel: 'SMS',
            status: 'Sent',
            sentAt: new Date(),
            sentBy,
          });
          smsFallbacks.push(smsDoc);
        } else {
          // MVP: Log + DB Save (Real WABA in Phase 2)
          console.log(
            `[WABA MVP] Template: ${template.name} | To: ${mobile} | Message: ${formattedMessage}`
          );
          const waDoc = await NotificationModel.create({
            type,
            refId,
            schoolId,
            studentId: sid,
            userId:
              body.userId && mongoose.Types.ObjectId.isValid(body.userId) ? body.userId : null,
            message: formattedMessage,
            mobile: String(mobile),
            templateName: template.name,
            channel: 'WhatsApp',
            status: 'Sent',
            sentAt: new Date(),
            sentBy,
          });
          created.push(waDoc);
        }
      }

      if (created.length === 0 && smsFallbacks.length === 0 && skipped.length > 0) {
        return sendError(res, 409, 'DUPLICATE_NOTIFICATION', 'Notification has already been sent.');
      }

      return res.status(201).json({
        success: true,
        message: 'Notification sent successfully.',
        data:
          studentIds.length === 1
            ? created[0] || smsFallbacks[0]
            : [...created, ...smsFallbacks],
        summary: {
          whatsappSent: created.length,
          smsFallbackSent: smsFallbacks.length,
          skippedCount: skipped.length,
          skipped,
        },
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to send WhatsApp notification.');
    }
  }

  async function saveFcmToken(req, res) {
    try {
      const body = req.body || {};
      const userId = body.userId || (req.user && (req.user.id || req.user.userId));
      const rawToken = body.fcmToken !== undefined ? body.fcmToken : body.token;
      const token = typeof rawToken === 'string' ? rawToken.trim() : '';
      const schoolId =
        body.schoolId && mongoose.Types.ObjectId.isValid(body.schoolId)
          ? body.schoolId
          : req.user && req.user.schoolId
            ? req.user.schoolId
            : null;
      const deviceInfo = typeof body.deviceInfo === 'string' ? body.deviceInfo.trim() : 'PWA';
      const isPwa = body.isPwa !== undefined ? Boolean(body.isPwa) : true;

      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Valid userId is required.');
      }
      if (!token) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'FCM token is required.');
      }

      const saved = await FcmTokenModel.findOneAndUpdate(
        { userId, token },
        {
          $set: {
            userId,
            schoolId,
            token,
            deviceInfo,
            isPwa,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      await UserModel.updateOne(
        { _id: userId },
        { $addToSet: { fcmTokens: token } }
      );

      return res.status(200).json({
        success: true,
        message: 'FCM token saved successfully.',
        data: saved,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to save FCM token.');
    }
  }

  return {
    getNotifications,
    markRead,
    sendNotification,
    sendWhatsApp,
    saveFcmToken,
  };
}

module.exports = {
  createNotificationController,
  WABA_TEMPLATES,
  MAX_BULK_NOTIFY,
};
