const { FeeStructure } = require('./fee-structure-model');
const { validateFeeStructureInput } = require('./fee-structure-validator');
const { paginateArray } = require('../../utils/pagination');

function createFeeStructureController({ FeeStructureModel = FeeStructure } = {}) {
  async function createFeeStructure(req, res) {
    try {
      const { valid, errors, sanitized } = validateFeeStructureInput(req.body);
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

      const existing = await FeeStructureModel.findOne({
        className: sanitized.className,
        academicYear: sanitized.academicYear,
      });
      if (existing) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_FEE_STRUCTURE',
            message: `Fee structure for ${sanitized.className} (${sanitized.academicYear}) already exists.`,
          },
        });
      }

      const created = await FeeStructureModel.create(sanitized);

      return res.status(201).json({
        success: true,
        message: 'Fee structure saved successfully.',
        data: created,
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_FEE_STRUCTURE',
            message: 'Fee structure for this class and academic year already exists.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Fee Structure banane me error aaya',
        },
      });
    }
  }

  async function listFeeStructures(req, res) {
    try {
      const filter = {};
      const classFilter = String(req.query.class || req.query.className || '').trim();
      const yearFilter = String(req.query.year || req.query.academicYear || '').trim();

      if (classFilter) {
        filter.className = classFilter;
      }
      if (yearFilter) {
        filter.academicYear = yearFilter;
      }

      const list = await FeeStructureModel.find(filter).sort({ created_at: -1 });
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
          message: err.message || 'Fee Structure list lane me error aaya',
        },
      });
    }
  }

  async function getFeeStructureById(req, res) {
    try {
      const { id } = req.params;
      const item = await FeeStructureModel.findById(id);

      if (!item) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Fee structure not found.',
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
            message: 'Fee structure not found.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Fee Structure lane me error aaya',
        },
      });
    }
  }

  async function updateFeeStructure(req, res) {
    try {
      const { id } = req.params;
      const existing = await FeeStructureModel.findById(id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Fee structure not found.',
          },
        });
      }

      const { valid, errors, sanitized } = validateFeeStructureInput(req.body);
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

      const duplicate = await FeeStructureModel.findOne({
        className: sanitized.className,
        academicYear: sanitized.academicYear,
      });
      if (duplicate && String(duplicate._id) !== String(id)) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_FEE_STRUCTURE',
            message: `Fee structure for ${sanitized.className} (${sanitized.academicYear}) already exists.`,
          },
        });
      }

      const updated = await FeeStructureModel.findByIdAndUpdate(
        id,
        { $set: sanitized },
        { new: true, runValidators: true }
      );

      return res.status(200).json({
        success: true,
        message: 'Fee structure updated successfully.',
        data: updated,
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Fee structure not found.',
          },
        });
      }
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_FEE_STRUCTURE',
            message: 'Fee structure for this class and academic year already exists.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to update fee structure.',
        },
      });
    }
  }

  return {
    createFeeStructure,
    listFeeStructures,
    getFeeStructureById,
    updateFeeStructure,
  };
}

module.exports = {
  createFeeStructureController,
};
