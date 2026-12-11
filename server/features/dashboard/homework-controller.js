const mongoose = require('mongoose');
const { Homework, HOMEWORK_STATUSES } = require('./homework-model');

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

function getTodayYMD() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getStartOfTodayUTC() {
  const ymd = getTodayYMD();
  return new Date(`${ymd}T00:00:00.000Z`);
}

function parseAndValidateFutureDueDate(val) {
  if (!val) return { error: 'Due Date aaj se aage honi chahiye' };
  const str = String(val).trim();
  if (!str) return { error: 'Due Date aaj se aage honi chahiye' };

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    return { error: 'Due Date aaj se aage honi chahiye' };
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const todayYMD = getTodayYMD();
    if (str <= todayYMD) {
      return { error: 'Due Date aaj se aage honi chahiye' };
    }
    return { date: new Date(`${str}T00:00:00.000Z`) };
  }

  if (parsed.getTime() <= Date.now()) {
    return { error: 'Due Date aaj se aage honi chahiye' };
  }

  return { date: parsed };
}

function isHomeworkOverdue(homework, startOfToday = getStartOfTodayUTC()) {
  if (!homework || homework.status !== 'Active' || !homework.dueDate) return false;
  const due = new Date(homework.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < startOfToday.getTime();
}

function serializeHomework(doc, startOfToday = getStartOfTodayUTC()) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const overdue = isHomeworkOverdue(obj, startOfToday);
  return {
    ...obj,
    isOverdue: overdue,
    displayStatus: obj.status === 'Inactive' ? 'Inactive' : overdue ? 'Overdue' : 'Pending',
  };
}

function createHomeworkController({ HomeworkModel = Homework } = {}) {
  async function createHomework(req, res) {
    try {
      const body = req.body || {};
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const description = typeof body.description === 'string' ? body.description.trim() : '';

      if (!title || !description) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Title / Description required hai');
      }

      const className = typeof body.className === 'string' ? body.className.trim() : '';
      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';

      if (!className || !subject) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Class aur Subject required hai');
      }

      const dueResult = parseAndValidateFutureDueDate(body.dueDate);
      if (dueResult.error) {
        return sendError(res, 400, 'VALIDATION_ERROR', dueResult.error);
      }

      const attachmentLink =
        typeof body.attachmentLink === 'string' ? body.attachmentLink.trim() : '';

      const assignedBy =
        typeof body.assignedBy === 'string' && body.assignedBy.trim()
          ? body.assignedBy.trim()
          : 'Teacher';

      const status =
        typeof body.status === 'string' && HOMEWORK_STATUSES.includes(body.status.trim())
          ? body.status.trim()
          : body.status
            ? null
            : 'Active';

      if (!status) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Status Active ya Inactive hona chahiye');
      }

      const created = await HomeworkModel.create({
        className,
        subject,
        title,
        description,
        dueDate: dueResult.date,
        attachmentLink,
        assignedBy,
        status,
      });

      return res.status(201).json({
        success: true,
        message: 'Homework assign ho gaya',
        data: serializeHomework(created),
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Homework save karne me error aaya');
    }
  }

  async function listHomework(req, res) {
    try {
      const rawClass =
        typeof req.query.class === 'string'
          ? req.query.class.trim()
          : typeof req.query.className === 'string'
            ? req.query.className.trim()
            : '';
      const rawSubject = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';
      const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim() : '';
      const rawSearch = typeof req.query.search === 'string' ? req.query.search.trim() : '';

      const startOfToday = getStartOfTodayUTC();
      const filter = {};

      if (rawClass) {
        filter.className = { $regex: new RegExp(`^${escapeRegex(rawClass)}$`, 'i') };
      }

      if (rawSubject) {
        filter.subject = { $regex: new RegExp(`^${escapeRegex(rawSubject)}$`, 'i') };
      }

      if (rawStatus) {
        if (HOMEWORK_STATUSES.includes(rawStatus)) {
          filter.status = rawStatus;
        } else if (rawStatus === 'Overdue') {
          filter.status = 'Active';
          filter.dueDate = { $lt: startOfToday };
        } else if (rawStatus === 'Pending') {
          filter.status = 'Active';
          filter.dueDate = { $gte: startOfToday };
        } else {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Status sahi nahi hai');
        }
      }

      if (rawSearch) {
        filter.title = { $regex: new RegExp(escapeRegex(rawSearch), 'i') };
      }

      const [items, allItems, allCorrections] = await Promise.all([
        HomeworkModel.find(filter).sort({ dueDate: 1, created_at: -1 }),
        HomeworkModel.find({}, { status: 1, dueDate: 1, type: 1, linkedId: 1, created_at: 1 }),
        HomeworkModel.find(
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

      const visibleItems = items.filter(isLatestEntry);
      const visibleAllItems = allItems.filter(isLatestEntry);

      const stats = {
        total: visibleAllItems.length,
        active: visibleAllItems.filter((h) => h.status === 'Active').length,
        overdue: visibleAllItems.filter((h) => isHomeworkOverdue(h, startOfToday)).length,
        inactive: visibleAllItems.filter((h) => h.status === 'Inactive').length,
        corrections: allCorrections.length,
      };

      return res.status(200).json({
        success: true,
        data: visibleItems.map((item) => serializeHomework(item, startOfToday)),
        stats,
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Homework load karne me error aaya');
    }
  }

  async function getHomeworkById(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return sendError(res, 400, 'INVALID_ID', 'Homework ID sahi nahi hai');
      }

      const homework = await HomeworkModel.findById(id);
      if (!homework) {
        return sendError(res, 404, 'NOT_FOUND', 'Homework nahi mila');
      }

      return res.status(200).json({
        success: true,
        data: serializeHomework(homework),
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Homework load karne me error aaya');
    }
  }

  async function updateHomework(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return sendError(res, 400, 'INVALID_ID', 'Homework ID sahi nahi hai');
      }

      const existing = await HomeworkModel.findById(id);
      if (!existing) {
        return sendError(res, 404, 'NOT_FOUND', 'Homework nahi mila');
      }

      const body = req.body || {};
      const updates = {};

      if (Object.prototype.hasOwnProperty.call(body, 'title')) {
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        if (!title) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Title / Description required hai');
        }
        updates.title = title;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'description')) {
        const description = typeof body.description === 'string' ? body.description.trim() : '';
        if (!description) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Title / Description required hai');
        }
        updates.description = description;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'className')) {
        const className = typeof body.className === 'string' ? body.className.trim() : '';
        if (!className) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Class aur Subject required hai');
        }
        updates.className = className;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'subject')) {
        const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
        if (!subject) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Class aur Subject required hai');
        }
        updates.subject = subject;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'dueDate')) {
        const dueResult = parseAndValidateFutureDueDate(body.dueDate);
        if (dueResult.error) {
          return sendError(res, 400, 'VALIDATION_ERROR', dueResult.error);
        }
        updates.dueDate = dueResult.date;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'attachmentLink')) {
        updates.attachmentLink =
          typeof body.attachmentLink === 'string' ? body.attachmentLink.trim() : '';
      }

      if (Object.prototype.hasOwnProperty.call(body, 'assignedBy')) {
        const assignedBy = typeof body.assignedBy === 'string' ? body.assignedBy.trim() : '';
        if (assignedBy) updates.assignedBy = assignedBy;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'status')) {
        const status = typeof body.status === 'string' ? body.status.trim() : '';
        if (!HOMEWORK_STATUSES.includes(status)) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Status Active ya Inactive hona chahiye');
        }
        updates.status = status;
      }

      const updated = await HomeworkModel.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true,
      });

      return res.status(200).json({
        success: true,
        message: 'Homework update ho gaya',
        data: serializeHomework(updated),
      });
    } catch (err) {
      return sendError(res, 500, 'SERVER_ERROR', err.message || 'Homework update karne me error aaya');
    }
  }

  async function deleteHomeworkBlocked(req, res) {
    return sendError(
      res,
      405,
      'DELETE_NOT_ALLOWED',
      'Homework delete nahi kar sakte, sirf Inactive kar sakte hain'
    );
  }

  return {
    createHomework,
    listHomework,
    getHomeworkById,
    updateHomework,
    deleteHomeworkBlocked,
  };
}

module.exports = {
  createHomeworkController,
  isHomeworkOverdue,
};
