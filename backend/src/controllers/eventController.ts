import { Request, Response } from 'express';
import { eventService } from '../services/eventService';
import {
  createEventSchema,
  eventListQuerySchema,
  eventSearchQuerySchema,
  updateEventSchema,
} from '../validators/eventValidator';
import { addSeatsSchema, idParamSchema } from '../validators/bookingValidator';
import { asyncHandler } from '../utils/asyncHandler';

export const eventController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const input = createEventSchema.parse(req.body);
    const event = await eventService.createEvent(input);

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event,
    });
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const query = eventListQuerySchema.parse(req.query);
    const result = await eventService.getUpcomingEvents({ ...query, includePast: false });

    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  search: asyncHandler(async (req: Request, res: Response) => {
    const query = eventSearchQuerySchema.parse(req.query);
    const result = await eventService.searchEvents({ ...query, includePast: false });

    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const { id } = idParamSchema.parse(req.params);
    const event = await eventService.getEventById(id);

    res.status(200).json({
      success: true,
      data: event,
    });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const { id } = idParamSchema.parse(req.params);
    const input = updateEventSchema.parse(req.body);
    const event = await eventService.updateEvent(id, input);

    res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: event,
    });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const { id } = idParamSchema.parse(req.params);
    const result = await eventService.deleteEvent(id);

    res.status(200).json({
      success: true,
      message: result.archived
        ? 'Event archived safely while preserving booking history'
        : 'Event deleted successfully',
      data: result,
    });
  }),

  addSeats: asyncHandler(async (req: Request, res: Response) => {
    const { id } = idParamSchema.parse(req.params);
    const { seats } = addSeatsSchema.parse(req.body);
    const event = await eventService.addSeats(id, seats);

    res.status(200).json({
      success: true,
      message: `Added ${seats} seat(s) successfully`,
      data: event,
    });
  }),
};
