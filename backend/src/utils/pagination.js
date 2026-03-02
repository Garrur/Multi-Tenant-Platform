/**
 * Offset pagination — for simple list endpoints.
 * Returns { skip, take, page, limit }
 */
export function offsetPagination(query) {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  return { skip: (page - 1) * limit, take: limit, page, limit };
}

/**
 * Cursor pagination — for large datasets (efficient at scale).
 * Expects query.cursor (UUID of last seen record) and query.limit.
 * Returns { cursor, take, limit }
 */
export function cursorPagination(query) {
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const cursor = query.cursor || null;
  return {
    take: limit + 1, // fetch one extra to detect hasNextPage
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    limit,
  };
}

/**
 * Process cursor result — splits the extra item off and returns nextCursor.
 */
export function processCursorResult(items, limit) {
  const hasNext = items.length > limit;
  const data = hasNext ? items.slice(0, limit) : items;
  const nextCursor = hasNext ? data[data.length - 1].id : null;
  return { data, nextCursor };
}
