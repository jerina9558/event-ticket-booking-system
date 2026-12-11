import { describe, it, expect, vi } from 'vitest';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { authenticate, requireAdmin } from '../../middleware/authMiddleware';
import { env } from '../../config/env';

function mockReq(authHeader?: string): Partial<Request> {
  return {
    headers: authHeader ? { authorization: authHeader } : {},
  };
}

describe('Auth & Admin Middleware (Unit Tests)', () => {
  it('calls next with UnauthorizedError when Authorization header is missing', () => {
    const next = vi.fn();
    authenticate(mockReq() as Request, {} as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 401 });
  });

  it('calls next with TokenExpiredError when token is expired', () => {
    const expired = jwt.sign(
      { userId: 1, email: 'a@b.com', role: 'USER' },
      env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const next = vi.fn();
    authenticate(mockReq(`Bearer ${expired}`) as Request, {} as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(jwt.TokenExpiredError);
  });

  it('attaches req.user on valid JWT and enforces requireAdmin', () => {
    const token = jwt.sign(
      { userId: 7, email: 'user@test.com', role: 'USER' },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    const req = mockReq(`Bearer ${token}`) as Request;
    const nextAuth = vi.fn();
    authenticate(req, {} as Response, nextAuth);
    expect(nextAuth).toHaveBeenCalledWith();
    expect(req.user).toEqual({ userId: 7, email: 'user@test.com', role: 'USER' });

    const nextAdmin = vi.fn();
    requireAdmin(req, {} as Response, nextAdmin);
    expect(nextAdmin.mock.calls[0][0]).toMatchObject({ statusCode: 403 });

    req.user.role = 'ADMIN';
    const nextAdminOk = vi.fn();
    requireAdmin(req, {} as Response, nextAdminOk);
    expect(nextAdminOk).toHaveBeenCalledWith();
  });
});
