import React, { useCallback, useEffect, useMemo, useState } from 'react';
import FeeStructureCard from '../components/FeeStructureCard';
import Pagination from '../components/Pagination';
import {
  createFeeStructure,
  getFeeStructures,
  updateFeeStructure,
} from '../services/feeService';
import { MESSAGES } from '../constants/messages';

const CLASS_OPTIONS = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
];

const YEAR_OPTIONS = ['2025-26', '2026-27', '2027-28'];

const ITEM_TYPE_OPTIONS = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'half-yearly', label: 'Half-Yearly' },
  { value: 'annual', label: 'Annual' },
  { value: 'one-time', label: 'One-Time' },
];

const DEFAULT_FEE_ITEMS = [
  { name: 'Tuition', amount: '', type: 'monthly' },
  { name: 'Admission', amount: '', type: 'one-time' },
  { name: 'Exam', amount: '', type: 'annual' },
  { name: 'Transport', amount: '', type: 'monthly' },
];

const INPUT_CLASS =
  'w-full h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function createInitialItems() {
  return DEFAULT_FEE_ITEMS.map((item) => ({ ...item }));
}

export default function FeeStructure() {
  const [editingId, setEditingId] = useState(null);
  const [className, setClassName] = useState('');
  const [academicYear, setAcademicYear] = useState('2026-27');
  const [feeItems, setFeeItems] = useState(createInitialItems);
  const [isActive, setIsActive] = useState(true);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [structures, setStructures] = useState([]);
  const [filterClass, setFilterClass] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');

  const totalAmount = useMemo(() => {
    const sum = feeItems.reduce((acc, item) => {
      const val = Number(item.amount);
      return acc + (Number.isFinite(val) && val >= 0 ? val : 0);
    }, 0);
    return Math.round(sum * 100) / 100;
  }, [feeItems]);

  useEffect(() => {
    setPage(1);
  }, [filterClass, filterYear]);

  const loadStructures = useCallback(async () => {
    setLoadingList(true);
    setListError('');
    try {
      const res = await getFeeStructures({
        className: filterClass,
        academicYear: filterYear,
        page,
        limit,
      });
      setStructures(Array.isArray(res.data) ? res.data : []);
      if (res && res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      setListError(err.message || 'Fee Structure list lane me error aaya');
      setStructures([]);
      setPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoadingList(false);
    }
  }, [filterClass, filterYear, page, limit]);

  useEffect(() => {
    loadStructures();
  }, [loadStructures]);

  function resetForm() {
    setEditingId(null);
    setClassName('');
    setAcademicYear('2026-27');
    setFeeItems(createInitialItems());
    setIsActive(true);
    setFieldErrors({});
    setFormError('');
  }

  function handleItemChange(index, field, value) {
    setFeeItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  function handleAddItem() {
    setFeeItems((prev) => [...prev, { name: '', amount: '', type: 'monthly' }]);
  }

  function handleRemoveItem(index) {
    if (feeItems.length <= 1) return;
    setFeeItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleEditStructure(structure) {
    setEditingId(structure._id || structure.id);
    setClassName(structure.className || '');
    setAcademicYear(structure.academicYear || '2026-27');
    setIsActive(structure.isActive !== false);
    setFeeItems(
      Array.isArray(structure.feeItems) && structure.feeItems.length > 0
        ? structure.feeItems.map((item) => ({
            name: item.name || '',
            amount: item.amount !== undefined && item.amount !== null ? String(item.amount) : '',
            type: item.type || 'monthly',
          }))
        : createInitialItems()
    );
    setFieldErrors({});
    setFormError('');
    setSuccessMsg('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSaving) return;

    const nextErrors = {};
    if (!className.trim()) {
      nextErrors.className = MESSAGES.ATTENDANCE_CLASS_REQUIRED;
    }
    if (!academicYear.trim()) {
      nextErrors.academicYear = 'Please select an academic year.';
    }

    const itemErrors = {};
    const preparedItems = [];
    feeItems.forEach((item, index) => {
      const errForIndex = {};
      const trimmedName = String(item.name || '').trim();
      const rawAmount = item.amount;
      const numericAmount = Number(rawAmount);

      if (!trimmedName) {
        errForIndex.name = 'Item name is required.';
      }
      if (
        rawAmount === '' ||
        rawAmount === null ||
        rawAmount === undefined ||
        !Number.isFinite(numericAmount) ||
        numericAmount < 0
      ) {
        errForIndex.amount = 'Amount must be 0 or greater.';
      }

      if (Object.keys(errForIndex).length > 0) {
        itemErrors[index] = errForIndex;
      } else {
        preparedItems.push({
          name: trimmedName,
          amount: Math.round(numericAmount * 100) / 100,
          type: item.type || 'monthly',
        });
      }
    });

    if (Object.keys(itemErrors).length > 0) {
      nextErrors.items = itemErrors;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError('');
    setSuccessMsg('');
    setIsSaving(true);

    const payload = {
      className: className.trim(),
      academicYear: academicYear.trim(),
      feeItems: preparedItems,
      totalAmount,
      isActive,
    };

    try {
      if (editingId) {
        await updateFeeStructure(editingId, payload);
        setSuccessMsg('Fee structure updated successfully.');
      } else {
        await createFeeStructure(payload);
        setSuccessMsg(MESSAGES.FEE_STRUCTURE_SAVED);
      }
      resetForm();
      await loadStructures();
    } catch (err) {
      setFormError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-200 pb-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? 'Edit Fee Structure' : 'Create Fee Structure'}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Configure fee items by Class and Academic Year
            </p>
          </div>
          {editingId ? (
            <button
              type="button"
              className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
              onClick={resetForm}
            >
              Cancel Edit
            </button>
          ) : null}
        </div>

        {formError ? (
          <div className="bg-red-100 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm" role="alert">
            {formError}
          </div>
        ) : null}

        {successMsg ? (
          <div
            className="bg-green-100 text-green-600 px-4 py-3 rounded-lg mb-4 text-sm font-medium"
            role="status"
          >
            {successMsg}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label htmlFor="fee-class-select" className={LABEL_CLASS}>
                Class <span className="text-red-600">*</span>
              </label>
              <select
                id="fee-class-select"
                className={INPUT_CLASS}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
              >
                <option value="">Select Class</option>
                {CLASS_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
              {fieldErrors.className ? (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.className}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="fee-year-select" className={LABEL_CLASS}>
                Academic Year <span className="text-red-600">*</span>
              </label>
              <select
                id="fee-year-select"
                className={INPUT_CLASS}
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
              >
                <option value="">Select Academic Year</option>
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              {fieldErrors.academicYear ? (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.academicYear}</p>
              ) : null}
            </div>
          </div>

          <div className="mb-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3">
              <h3 className="text-base font-semibold text-slate-900">Fee Items</h3>
              <button
                type="button"
                className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
                onClick={handleAddItem}
              >
                + Add Item
              </button>
            </div>

            <div className="space-y-4">
              {feeItems.map((item, index) => {
                const itemErr = (fieldErrors.items && fieldErrors.items[index]) || {};
                return (
                  <div
                    key={index}
                    className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50"
                  >
                    <div>
                      <label htmlFor={`fee-item-name-${index}`} className={LABEL_CLASS}>
                        Fee Item Name <span className="text-red-600">*</span>
                      </label>
                      <input
                        id={`fee-item-name-${index}`}
                        type="text"
                        className={INPUT_CLASS}
                        value={item.name}
                        onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                        placeholder="e.g., Tuition, Admission, Exam"
                      />
                      {itemErr.name ? (
                        <p className="text-xs text-red-600 mt-1">{itemErr.name}</p>
                      ) : null}
                    </div>

                    <div>
                      <label htmlFor={`fee-item-amount-${index}`} className={LABEL_CLASS}>
                        Amount (₹) <span className="text-red-600">*</span>
                      </label>
                      <input
                        id={`fee-item-amount-${index}`}
                        type="number"
                        min="0"
                        step="1"
                        className={INPUT_CLASS}
                        value={item.amount}
                        onChange={(e) => handleItemChange(index, 'amount', e.target.value)}
                        placeholder="0"
                      />
                      {itemErr.amount ? (
                        <p className="text-xs text-red-600 mt-1">{itemErr.amount}</p>
                      ) : null}
                    </div>

                    <div>
                      <label htmlFor={`fee-item-type-${index}`} className={LABEL_CLASS}>
                        Frequency / Type
                      </label>
                      <select
                        id={`fee-item-type-${index}`}
                        className={INPUT_CLASS}
                        value={item.type}
                        onChange={(e) => handleItemChange(index, 'type', e.target.value)}
                      >
                        {ITEM_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-end">
                      {feeItems.length > 1 ? (
                        <button
                          type="button"
                          className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-red-600 hover:bg-red-50 text-sm font-semibold cursor-pointer transition-colors"
                          onClick={() => handleRemoveItem(index)}
                        >
                          Remove Item
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center border-t border-slate-200 pt-4">
            <div className="flex items-center gap-6">
              <div>
                <span className="block text-sm font-medium text-slate-500">Total Amount</span>
                <span
                  className="text-2xl font-bold text-slate-900"
                  data-testid="fee-total-amount"
                >
                  ₹{totalAmount.toLocaleString('en-IN')}
                </span>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-200 text-blue-700 focus:ring-blue-700"
                />
                Active
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full md:w-auto h-[44px] px-6 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Fee Structure'
                    : 'Save Fee Structure'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Fee Structure List</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
          <div>
            <label htmlFor="filter-fee-class" className={LABEL_CLASS}>
              Filter by Class
            </label>
            <select
              id="filter-fee-class"
              className={INPUT_CLASS}
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
            >
              <option value="">All Classes</option>
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-fee-year" className={LABEL_CLASS}>
              Filter by Academic Year
            </label>
            <select
              id="filter-fee-year"
              className={INPUT_CLASS}
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
            >
              <option value="">All Years</option>
              {YEAR_OPTIONS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {listError ? (
          <div className="bg-red-100 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm" role="alert">
            {listError}
          </div>
        ) : null}

        {loadingList ? (
          <p className="text-center text-slate-500 py-8 text-sm">Loading fee structures...</p>
        ) : structures.length === 0 ? (
          <div className="rounded-xl border border-slate-200 p-8 text-center">
            <p className="text-slate-500 text-sm">No fee structures found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <section
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
              aria-label="Fee Structure List"
            >
              {structures.map((structure) => (
                <FeeStructureCard
                  key={structure._id || structure.id}
                  structure={structure}
                  onEdit={handleEditStructure}
                />
              ))}
            </section>
            <Pagination
              page={page}
              limit={limit}
              total={pagination.total}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
              itemLabel="structures"
            />
          </div>
        )}
      </div>
    </div>
  );
}
