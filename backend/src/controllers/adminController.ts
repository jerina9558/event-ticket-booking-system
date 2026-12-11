import { Request, Response } from 'express';
import { adminService } from '../services/adminService';
import { eventService } from '../services/eventService';
import { eventListQuerySchema } from '../validators/eventValidator';
import { asyncHandler } from '../utils/asyncHandler';

export const adminController = {
  getStats: asyncHandler(async (_req: Request, res: Response) => {
    const stats = await adminService.getDashboardStats();
    res.status(200).json({
      success: true,
      data: stats,
    });
  }),

  listAllEvents: asyncHandler(async (req: Request, res: Response) => {
    const query = eventListQuerySchema.parse(req.query);
    const result = await eventService.getUpcomingEvents({ ...query, includePast: true });
    res.status(200).json({
      success: true,
      data: result,
    });
  }),
};
