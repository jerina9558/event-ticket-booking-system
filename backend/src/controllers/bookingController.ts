import { Request, Response } from 'express';
import { bookingService } from '../services/bookingService';
import { bookTicketsSchema, idParamSchema } from '../validators/bookingValidator';
import { asyncHandler } from '../utils/asyncHandler';
import { UnauthorizedError } from '../utils/errors';

export const bookingController = {
  book: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();
    const { id: eventId } = idParamSchema.parse(req.params);
    const { tickets } = bookTicketsSchema.parse(req.body);

    const booking = await bookingService.bookTickets(req.user.userId, eventId, tickets);

    res.status(201).json({
      success: true,
      message: 'Tickets booked successfully',
      data: booking,
    });
  }),

  getMyBookings: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();
    const result = await bookingService.getUserBookings(req.user.userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  cancel: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();
    const { id: bookingId } = idParamSchema.parse(req.params);

    const booking = await bookingService.cancelBooking(req.user.userId, bookingId);

    res.status(200).json({
      success: true,
      message: 'Booking cancelled and seats restored successfully',
      data: booking,
    });
  }),
};
