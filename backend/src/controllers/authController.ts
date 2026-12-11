import { Request, Response } from 'express';
import { authService } from '../services/authService';
import { loginSchema, registerSchema } from '../validators/authValidator';
import { asyncHandler } from '../utils/asyncHandler';

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const input = registerSchema.parse(req.body);
    const result = await authService.register(input);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: result,
    });
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const input = loginSchema.parse(req.body);
    const result = await authService.login(input);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  }),
};
