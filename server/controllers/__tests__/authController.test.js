import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockSign = vi.fn(() => 'signed-token');
const mockFindOne = vi.fn();
const mockCreate = vi.fn();
const mockFindById = vi.fn();

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: (...args) => mockSign(...args),
  },
}));

vi.mock('../../models/User.js', () => ({
  default: {
    findOne: (...args) => mockFindOne(...args),
    create: (...args) => mockCreate(...args),
    findById: (...args) => mockFindById(...args),
  },
}));

import { getMe, loginUser, registerUser } from '../authController.js';

const createRes = () => {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
};

describe('authController unit tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
  });

  describe('registerUser', () => {
    it('returns 400 when email or password is missing', async () => {
      const req = { body: { email: '', password: '' } };
      const res = createRes();

      await registerUser(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false })
      );
    });

    it('returns 400 when password is shorter than 6 chars', async () => {
      const req = { body: { email: 'test@site.com', password: '123' } };
      const res = createRes();

      await registerUser(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Password must be at least 6 characters long.',
        })
      );
    });

    it('returns 409 when account already exists', async () => {
      mockFindOne.mockResolvedValue({ _id: 'u1' });
      const req = { body: { email: 'test@site.com', password: '123456' } };
      const res = createRes();

      await registerUser(req, res);

      expect(mockFindOne).toHaveBeenCalledWith({ email: 'test@site.com' });
      expect(res.status).toHaveBeenCalledWith(409);
    });

    it('creates user and returns token payload on success', async () => {
      mockFindOne.mockResolvedValue(null);
      mockCreate.mockResolvedValue({
        _id: 'u2',
        name: 'Test',
        email: 'test@site.com',
        role: 'designer',
      });

      const req = { body: { email: 'test@site.com', password: '123456' } };
      const res = createRes();

      await registerUser(req, res);

      expect(mockCreate).toHaveBeenCalled();
      expect(mockSign).toHaveBeenCalledWith({ id: 'u2' }, 'test-secret', {
        expiresIn: '7d',
      });
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          token: 'signed-token',
          user: expect.objectContaining({ id: 'u2' }),
        })
      );
    });
  });

  describe('loginUser', () => {
    it('returns 400 when email or password is missing', async () => {
      const req = { body: { email: '', password: '' } };
      const res = createRes();

      await loginUser(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('returns 401 when user is not found', async () => {
      mockFindOne.mockResolvedValue(null);
      const req = { body: { email: 'no@user.com', password: '123456' } };
      const res = createRes();

      await loginUser(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('returns 401 when password does not match', async () => {
      mockFindOne.mockResolvedValue({
        _id: 'u3',
        matchPassword: vi.fn().mockResolvedValue(false),
      });

      const req = { body: { email: 'test@site.com', password: 'badpass' } };
      const res = createRes();

      await loginUser(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('returns token and user when login succeeds', async () => {
      mockFindOne.mockResolvedValue({
        _id: 'u4',
        name: 'Valid User',
        email: 'test@site.com',
        role: 'designer',
        matchPassword: vi.fn().mockResolvedValue(true),
      });

      const req = { body: { email: 'test@site.com', password: '123456' } };
      const res = createRes();

      await loginUser(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          token: 'signed-token',
          user: expect.objectContaining({ id: 'u4' }),
        })
      );
    });
  });

  describe('getMe', () => {
    it('returns 404 when user is not found', async () => {
      mockFindById.mockReturnValue({
        select: vi.fn().mockResolvedValue(null),
      });

      const req = { user: { id: 'missing-id' } };
      const res = createRes();

      await getMe(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('returns current user payload when found', async () => {
      mockFindById.mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: 'u5',
          name: 'Me User',
          email: 'me@site.com',
          role: 'designer',
        }),
      });

      const req = { user: { id: 'u5' } };
      const res = createRes();

      await getMe(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          user: expect.objectContaining({ id: 'u5', email: 'me@site.com' }),
        })
      );
    });
  });
});
