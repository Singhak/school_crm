const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  parsePaginationQuery,
  buildPaginationMeta,
  paginateArray,
} = require('../../server/utils/pagination');

test('parsePaginationQuery returns isPaginated=false when page and limit are omitted', () => {
  const result = parsePaginationQuery({});
  assert.equal(result.isPaginated, false);
  assert.equal(result.page, 1);
  assert.equal(result.limit, DEFAULT_PAGE_LIMIT);
  assert.equal(result.skip, 0);
});

test('parsePaginationQuery parses valid page and limit and clamps bounds', () => {
  const result = parsePaginationQuery({ page: '3', limit: '25' });
  assert.equal(result.isPaginated, true);
  assert.equal(result.page, 3);
  assert.equal(result.limit, 25);
  assert.equal(result.skip, 50);

  const clamped = parsePaginationQuery({ page: '-2', limit: '9999' });
  assert.equal(clamped.isPaginated, true);
  assert.equal(clamped.page, 1);
  assert.equal(clamped.limit, MAX_PAGE_LIMIT);
  assert.equal(clamped.skip, 0);
});

test('paginateArray returns full array when unpaginated and slices when paginated', () => {
  const items = Array.from({ length: 45 }, (_, i) => ({ id: i + 1 }));

  const unpaginated = paginateArray(items, {});
  assert.equal(unpaginated.data.length, 45);
  assert.equal(unpaginated.pagination.total, 45);
  assert.equal(unpaginated.pagination.totalPages, 1);
  assert.equal(unpaginated.pagination.hasNextPage, false);
  assert.equal(unpaginated.pagination.hasPrevPage, false);

  const page2 = paginateArray(items, { page: '2', limit: '20' });
  assert.equal(page2.data.length, 20);
  assert.equal(page2.data[0].id, 21);
  assert.equal(page2.data[19].id, 40);
  assert.deepEqual(page2.pagination, {
    page: 2,
    limit: 20,
    total: 45,
    totalPages: 3,
    hasNextPage: true,
    hasPrevPage: true,
  });

  const page3 = paginateArray(items, { page: '3', limit: '20' });
  assert.equal(page3.data.length, 5);
  assert.equal(page3.data[0].id, 41);
  assert.equal(page3.pagination.hasNextPage, false);
  assert.equal(page3.pagination.hasPrevPage, true);
});

test('buildPaginationMeta handles empty collections cleanly', () => {
  assert.deepEqual(
    buildPaginationMeta({ page: 1, limit: 20, total: 0, isPaginated: true }),
    {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    }
  );
  assert.deepEqual(
    buildPaginationMeta({ page: 1, limit: 0, total: 0, isPaginated: false }),
    {
      page: 1,
      limit: 0,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    }
  );
});
