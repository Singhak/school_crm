/**
 * Shared pagination helpers for list API endpoints.
 *
 * Backward-compatible contract:
 * - When neither `page` nor `limit` is provided in `query`, all items are returned
 *   alongside `pagination` metadata so existing callers/tests expecting the full
 *   list continue to work unchanged.
 * - When `page` or `limit` is provided, results are sliced/queried for that page
 *   and `pagination` reflects `{ page, limit, total, totalPages, hasNextPage, hasPrevPage }`.
 */

const DEFAULT_PAGE_LIMIT = 20;
const MAX_PAGE_LIMIT = 200;

function parsePositiveInt(value) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return null;
  return parsed;
}

function parsePaginationQuery(query = {}, options = {}) {
  const defaultLimit = options.defaultLimit || DEFAULT_PAGE_LIMIT;
  const maxLimit = options.maxLimit || MAX_PAGE_LIMIT;
  const forcePaginate = Boolean(options.forcePaginate);

  const hasPageParam = query && query.page !== undefined && query.page !== '';
  const hasLimitParam = query && query.limit !== undefined && query.limit !== '';
  const isPaginated = forcePaginate || hasPageParam || hasLimitParam;

  const parsedPage = parsePositiveInt(query && query.page);
  const parsedLimit = parsePositiveInt(query && query.limit);

  const page = parsedPage || 1;
  const limit = Math.min(Math.max(parsedLimit || defaultLimit, 1), maxLimit);
  const skip = (page - 1) * limit;

  return {
    isPaginated,
    page,
    limit,
    skip,
  };
}

function buildPaginationMeta({ page, limit, total, isPaginated }) {
  const safeTotal = Math.max(0, Number(total) || 0);
  if (!isPaginated) {
    return {
      page: 1,
      limit: safeTotal,
      total: safeTotal,
      totalPages: safeTotal > 0 ? 1 : 0,
      hasNextPage: false,
      hasPrevPage: false,
    };
  }

  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / limit);
  return {
    page,
    limit,
    total: safeTotal,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

function paginateArray(items = [], query = {}, options = {}) {
  const list = Array.isArray(items) ? items : [];
  const total = list.length;
  const { isPaginated, page, limit, skip } = parsePaginationQuery(query, options);

  const data = isPaginated ? list.slice(skip, skip + limit) : list;
  const pagination = buildPaginationMeta({ page, limit, total, isPaginated });

  return { data, pagination };
}

async function paginateModelQuery(Model, filter = {}, query = {}, options = {}) {
  const {
    sort = { created_at: -1 },
    select = null,
    populate = null,
    lean = false,
    defaultLimit = DEFAULT_PAGE_LIMIT,
    maxLimit = MAX_PAGE_LIMIT,
    forcePaginate = false,
  } = options;

  const { isPaginated, page, limit, skip } = parsePaginationQuery(query, {
    defaultLimit,
    maxLimit,
    forcePaginate,
  });

  const buildFindQuery = () => {
    let q = Model.find(filter);
    if (select) q = q.select(select);
    if (populate) {
      if (Array.isArray(populate)) {
        for (const pop of populate) {
          q = Array.isArray(pop) ? q.populate(pop[0], pop[1]) : q.populate(pop);
        }
      } else {
        q = q.populate(populate);
      }
    }
    if (sort) q = q.sort(sort);
    if (isPaginated) {
      q = q.skip(skip).limit(limit);
    }
    if (lean) q = q.lean();
    return q;
  };

  if (!isPaginated) {
    const data = await buildFindQuery();
    const pagination = buildPaginationMeta({
      page: 1,
      limit: data.length,
      total: data.length,
      isPaginated: false,
    });
    return { data, pagination };
  }

  const [total, data] = await Promise.all([
    Model.countDocuments(filter),
    buildFindQuery(),
  ]);

  const pagination = buildPaginationMeta({ page, limit, total, isPaginated: true });
  return { data, pagination };
}

module.exports = {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  parsePaginationQuery,
  buildPaginationMeta,
  paginateArray,
  paginateModelQuery,
};
