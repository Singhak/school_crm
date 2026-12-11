const mongoose = require('mongoose');
const { Notice, NOTICE_PRIORITIES, NOTICE_STATUSES } = require('./notice-model');
const { TeacherAssign } = require('../teachers/teacher-assign-model');
const { Teacher } = require('../teachers/teacher-model');
const { hasAnyRole } = require('../../middlewares/auth');
const {
  isTeacherRole,
  getTeacherAssignments,
  isClassAssigned,
  sendScopeForbidden,
} = require('../../middlewares/teacher-scope');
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

function parsePublishDate(val) {
  if (!val) return new Date();
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function createNoticeController({
  NoticeModel = Notice,
  TeacherAssignModel = TeacherAssign,
  TeacherModel = Teacher,
} = {}) {
  async function createNotice(req, res) {
    try {
      if (!hasAnyRole(req.user, ['admin', 'owner', 'principal', 'teacher', 'receptionist'])) {
        return sendError(res, 403, 'FORBIDDEN', 'You do not have permission to perform this action.');
      }

      const body = req.body || {};
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';

      if (!title || !message) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Title and message are required.');
      }

      const className =
        typeof body.className === 'string' && body.className.trim()
          ? body.className.trim()
          : 'All';

      if (isTeacherRole(req)) {
        const { assignments } = await getTeacherAssignments(req, {
          TeacherAssignModel,
          TeacherModel,
        });
        if (className.toLowerCase() === 'all' || !isClassAssigned(assignments, className)) {
          return sendScopeForbidden(
            res,
            'You can only send notices to your assigned classes.'
          );
        }
      }

      const priority =
        typeof body.priority === 'string' && NOTICE_PRIORITIES.includes(body.priority.trim())
          ? body.priority.trim()
          : body.priority
            ? null
            : 'Normal';

      if (!priority) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Priority must be Normal or Important.');
      }

      const status =
        typeof body.status === 'string' && NOTICE_STATUSES.includes(body.status.trim())
          ? body.status.trim()
          : body.status
            ? null
            : 'Active';

      if (!status) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Status must be Active or Inactive.');
      }

      const publishDate = parsePublishDate(body.publishDate);
      if (!publishDate) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid publish date.');
      }

      const createdBy =
        typeof body.createdBy === 'string' && body.createdBy.trim()
          ? body.createdBy.trim()
          : 'Admin';

      const created = await NoticeModel.create({
        title,
        message,
        className,
        publishDate,
        priority,
        createdBy,
        status,
      });

      return res.status(201).json({
        success: true,
        message: 'Notice saved successfully.',
        data: created,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to save notice.');
    }
  }

  async function listNotices(req, res) {
    try {
      const rawClass =
        typeof req.query.class === 'string'
          ? req.query.class.trim()
          : typeof req.query.className === 'string'
            ? req.query.className.trim()
            : '';
      const rawPriority = typeof req.query.priority === 'string' ? req.query.priority.trim() : '';
      const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim() : '';

      const filter = {};

      if (rawClass) {
        if (rawClass.toLowerCase() === 'all') {
          filter.className = { $regex: new RegExp('^all$', 'i') };
        } else {
          filter.$or = [
            { className: { $regex: new RegExp(`^${escapeRegex(rawClass)}$`, 'i') } },
            { className: { $regex: new RegExp('^all$', 'i') } },
          ];
        }
      }

      if (rawPriority) {
        if (!NOTICE_PRIORITIES.includes(rawPriority)) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Priority must be Normal or Important.');
        }
        filter.priority = rawPriority;
      }

      if (rawStatus) {
        if (!NOTICE_STATUSES.includes(rawStatus)) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Status must be Active or Inactive.');
        }
        filter.status = rawStatus;
      }

      const [notices, allNotices, allCorrections] = await Promise.all([
        NoticeModel.find(filter).sort({ priority: 1, publishDate: -1, created_at: -1 }),
        NoticeModel.find({}, { priority: 1, status: 1, type: 1, linkedId: 1, created_at: 1 }),
        NoticeModel.find(
          { type: 'correction', linkedId: { $ne: null } },
          { _id: 1, linkedId: 1, created_at: 1 }
        ).sort({ created_at: -1 }),
      ]);

      const supersededIds = new Set(allCorrections.map((c) => String(c.linkedId)));
      const latestCorrectionByRoot = new Map();
      for (const c of allCorrections) {
        const rootKey = String(c.linkedId);
        if (!latestCorrectionByRoot.has(rootKey)) {
          latestCorrectionByRoot.set(rootKey, String(c._id));
        }
      }

      const isLatestEntry = (doc) => {
        const idStr = String(doc._id);
        if (supersededIds.has(idStr)) return false;
        if (doc.type === 'correction' && doc.linkedId) {
          return latestCorrectionByRoot.get(String(doc.linkedId)) === idStr;
        }
        return true;
      };

      const visibleNotices = notices.filter(isLatestEntry);
      const visibleAllNotices = allNotices.filter(isLatestEntry);

      const stats = {
        total: visibleAllNotices.length,
        important: visibleAllNotices.filter((n) => n.priority === 'Important' && n.status === 'Active').length,
        active: visibleAllNotices.filter((n) => n.status === 'Active').length,
        inactive: visibleAllNotices.filter((n) => n.status === 'Inactive').length,
        corrections: allCorrections.length,
      };

      const { data, pagination } = paginateArray(visibleNotices, req.query);

      return res.status(200).json({
        success: true,
        data,
        stats,
        pagination,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to load notices.');
    }
  }

  async function getNoticeById(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return sendError(res, 400, 'INVALID_ID', 'Invalid notice ID.');
      }

      const notice = await NoticeModel.findById(id);
      if (!notice) {
        return sendError(res, 404, 'NOT_FOUND', 'Notice not found.');
      }

      return res.status(200).json({
        success: true,
        data: notice,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to load notice.');
    }
  }

  async function updateNotice(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return sendError(res, 400, 'INVALID_ID', 'Invalid notice ID.');
      }

      const existing = await NoticeModel.findById(id);
      if (!existing) {
        return sendError(res, 404, 'NOT_FOUND', 'Notice not found.');
      }

      const body = req.body || {};
      const updates = {};

      if (Object.prototype.hasOwnProperty.call(body, 'title')) {
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        if (!title) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Title and message are required.');
        }
        updates.title = title;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'message')) {
        const message = typeof body.message === 'string' ? body.message.trim() : '';
        if (!message) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Title and message are required.');
        }
        updates.message = message;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'className')) {
        const className = typeof body.className === 'string' ? body.className.trim() : '';
        updates.className = className || 'All';
      }

      if (Object.prototype.hasOwnProperty.call(body, 'publishDate')) {
        const publishDate = parsePublishDate(body.publishDate);
        if (!publishDate) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid publish date.');
        }
        updates.publishDate = publishDate;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'priority')) {
        const priority = typeof body.priority === 'string' ? body.priority.trim() : '';
        if (!NOTICE_PRIORITIES.includes(priority)) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Priority must be Normal or Important.');
        }
        updates.priority = priority;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'status')) {
        const status = typeof body.status === 'string' ? body.status.trim() : '';
        if (!NOTICE_STATUSES.includes(status)) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Status must be Active or Inactive.');
        }
        updates.status = status;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'createdBy')) {
        const createdBy = typeof body.createdBy === 'string' ? body.createdBy.trim() : '';
        if (createdBy) updates.createdBy = createdBy;
      }

      const updated = await NoticeModel.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true,
      });

      return res.status(200).json({
        success: true,
        message: 'Notice updated successfully.',
        data: updated,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Unable to update notice.');
    }
  }

  async function deleteNoticeBlocked(req, res) {
    return sendError(
      res,
      405,
      'DELETE_NOT_ALLOWED',
      'Deletion is not allowed. You can only mark notices as Inactive.'
    );
  }

  return {
    createNotice,
    listNotices,
    getNoticeById,
    updateNotice,
    deleteNoticeBlocked,
  };
}

module.exports = { createNoticeController };
