import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { sendPaginated } from '../../utils/response.js';
import { cursorPagination, processCursorResult } from '../../utils/pagination.js';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { rateLimiter } from '../../middleware/rateLimiter.js';

const router = Router();
router.use(authenticate, rateLimiter());

router.get('/', asyncHandler(async (req, res) => {
  const { take, cursor, limit, skip } = cursorPagination(req.query);
  const where = {
    tenantId: req.tenantId,
    ...(req.query.userId ? { userId: req.query.userId } : {}),
    ...(req.query.action ? { action: { contains: req.query.action } } : {}),
    ...(req.query.from || req.query.to ? {
      createdAt: {
        ...(req.query.from ? { gte: new Date(req.query.from) } : {}),
        ...(req.query.to ? { lte: new Date(req.query.to) } : {}),
      }
    } : {}),
  };

  const raw = await prisma.activityLog.findMany({
    where,
    take,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { firstName: true, lastName: true, email: true } } },
  });

  const { data, nextCursor } = processCursorResult(raw, limit);
  sendPaginated(res, { data, limit, cursor: nextCursor });
}));

export default router;
