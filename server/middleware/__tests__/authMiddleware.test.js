import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockVerify = vi.fn();
const mockFindById = vi.fn();

vi.mock('jsonwebtoken', () => ({
  default: {
    verify: (...args) => mockVerify(...args),
  },
}));

vi.mock('../../models/User.js', () => ({
  default: {
    findById: (...args) => mockFindById(...args),
  },
}));

import { protect } from '../authMiddleware.js';

const createRes = () => {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
};

describe('authMiddleware unit tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
  });

  it('returns 401 when no bearer token is provided', async () => {
    const req = { headers: {} };
    const res = createRes();
    const next = vi.fn();

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Not authorized. No token provided.',
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when token verification fails', async () => {
    const req = { headers: { authorization: 'Bearer bad-token' } };
    const res = createRes();
    const next = vi.fn();

    mockVerify.mockImplementation(() => {
      throw new Error('invalid token');
    });

    await protect(req, res, next);

    expect(mockVerify).toHaveBeenCalledWith('bad-token', 'test-secret');
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Not authorized. Invalid token.',
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when decoded user no longer exists', async () => {
    const req = { headers: { authorization: 'Bearer good-token' } };
    const res = createRes();
    const next = vi.fn();

    mockVerify.mockReturnValue({ id: 'u1' });
    mockFindById.mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Not authorized. User no longer exists.',
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('attaches user and calls next on valid token', async () => {
    const req = { headers: { authorization: 'Bearer good-token' } };
    const res = createRes();
    const next = vi.fn();
    const foundUser = { _id: 'u2', email: 'test@site.com' };

    mockVerify.mockReturnValue({ id: 'u2' });
    mockFindById.mockReturnValue({
      select: vi.fn().mockResolvedValue(foundUser),
    });

    await protect(req, res, next);

    expect(req.user).toEqual(foundUser);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });
});
