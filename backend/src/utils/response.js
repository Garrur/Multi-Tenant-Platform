/**
 * Standardized JSON response helpers.
 */
export const sendSuccess = (res, data = null, message = 'Success', statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

export const sendCreated = (res, data = null, message = 'Created') =>
  sendSuccess(res, data, message, 201);

export const sendPaginated = (res, { data, total, page, limit, cursor }) =>
  res.status(200).json({
    success: true,
    data,
    pagination: {
      total: total ?? undefined,
      page: page ?? undefined,
      limit,
      hasNextPage: cursor ? true : data.length === limit,
      nextCursor: cursor ?? undefined,
    },
  });
