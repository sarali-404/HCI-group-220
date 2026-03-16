import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockCreate = vi.fn();
const mockFind = vi.fn();
const mockFindById = vi.fn();
const mockFindByIdAndDelete = vi.fn();

vi.mock('../../models/Design.js', () => ({
  default: {
    create: (...args) => mockCreate(...args),
    find: (...args) => mockFind(...args),
    findById: (...args) => mockFindById(...args),
    findByIdAndDelete: (...args) => mockFindByIdAndDelete(...args),
  },
}));

import {
  createDesign,
  deleteDesign,
  getDesignById,
  getUserDesigns,
  updateDesign,
} from '../designController.js';

const createRes = () => {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
};

describe('designController unit tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createDesign', () => {
    it('creates design with defaults and returns 201', async () => {
      const req = {
        body: { roomData: { length: 8, width: 6 } },
        user: { _id: 'u1' },
      };
      const res = createRes();

      mockCreate.mockResolvedValue({ _id: 'd1', name: 'Untitled Design' });

      await createDesign(req, res);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Untitled Design',
          user: 'u1',
          furniture: [],
        })
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, design: expect.any(Object) })
      );
    });

    it('returns 500 when create throws', async () => {
      const req = { body: { name: 'My Design' }, user: { _id: 'u1' } };
      const res = createRes();
      mockCreate.mockRejectedValue(new Error('db fail'));

      await createDesign(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false })
      );
    });
  });

  describe('getUserDesigns', () => {
    it('returns user designs sorted by updatedAt desc', async () => {
      const req = { user: { _id: 'u2' } };
      const res = createRes();
      const designs = [{ _id: 'd1' }, { _id: 'd2' }];
      const sortMock = vi.fn().mockResolvedValue(designs);
      mockFind.mockReturnValue({ sort: sortMock });

      await getUserDesigns(req, res);

      expect(mockFind).toHaveBeenCalledWith({ user: 'u2' });
      expect(sortMock).toHaveBeenCalledWith({ updatedAt: -1 });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, designs })
      );
    });

    it('returns 500 when find throws', async () => {
      const req = { user: { _id: 'u2' } };
      const res = createRes();
      const sortMock = vi.fn().mockRejectedValue(new Error('db fail'));
      mockFind.mockReturnValue({ sort: sortMock });

      await getUserDesigns(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('getDesignById', () => {
    it('returns 404 when design not found', async () => {
      const req = { params: { id: 'missing' }, user: { _id: 'u3' } };
      const res = createRes();
      mockFindById.mockResolvedValue(null);

      await getDesignById(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('returns 403 when user is not owner', async () => {
      const req = { params: { id: 'd1' }, user: { _id: 'u3' } };
      const res = createRes();
      mockFindById.mockResolvedValue({ user: { toString: () => 'other-user' } });

      await getDesignById(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('returns design when owner is valid', async () => {
      const req = { params: { id: 'd1' }, user: { _id: 'u3' } };
      const res = createRes();
      const design = { _id: 'd1', user: { toString: () => 'u3' } };
      mockFindById.mockResolvedValue(design);

      await getDesignById(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, design })
      );
    });

    it('returns 500 when findById throws', async () => {
      const req = { params: { id: 'd1' }, user: { _id: 'u3' } };
      const res = createRes();
      mockFindById.mockRejectedValue(new Error('db fail'));

      await getDesignById(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('updateDesign', () => {
    it('returns 404 when design not found', async () => {
      const req = { params: { id: 'missing' }, user: { _id: 'u4' }, body: {} };
      const res = createRes();
      mockFindById.mockResolvedValue(null);

      await updateDesign(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('returns 403 when user is not owner', async () => {
      const req = { params: { id: 'd1' }, user: { _id: 'u4' }, body: {} };
      const res = createRes();
      mockFindById.mockResolvedValue({ user: { toString: () => 'other-user' } });

      await updateDesign(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('updates provided fields and saves design', async () => {
      const save = vi.fn().mockResolvedValue(undefined);
      const design = {
        user: { toString: () => 'u4' },
        name: 'Old',
        roomData: { a: 1 },
        furniture: [],
        save,
      };
      mockFindById.mockResolvedValue(design);

      const req = {
        params: { id: 'd1' },
        user: { _id: 'u4' },
        body: {
          name: 'New Name',
          roomData: { length: 9 },
          furniture: [{ id: 'f1' }],
        },
      };
      const res = createRes();

      await updateDesign(req, res);

      expect(design.name).toBe('New Name');
      expect(design.roomData).toEqual({ length: 9 });
      expect(design.furniture).toEqual([{ id: 'f1' }]);
      expect(save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('returns 500 when update flow throws', async () => {
      const req = { params: { id: 'd1' }, user: { _id: 'u4' }, body: {} };
      const res = createRes();
      mockFindById.mockRejectedValue(new Error('db fail'));

      await updateDesign(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('deleteDesign', () => {
    it('returns 404 when design not found', async () => {
      const req = { params: { id: 'missing' }, user: { _id: 'u5' } };
      const res = createRes();
      mockFindById.mockResolvedValue(null);

      await deleteDesign(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('returns 403 when user is not owner', async () => {
      const req = { params: { id: 'd1' }, user: { _id: 'u5' } };
      const res = createRes();
      mockFindById.mockResolvedValue({ user: { toString: () => 'other-user' } });

      await deleteDesign(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('deletes and returns success when owner matches', async () => {
      const req = { params: { id: 'd1' }, user: { _id: 'u5' } };
      const res = createRes();
      mockFindById.mockResolvedValue({ user: { toString: () => 'u5' } });
      mockFindByIdAndDelete.mockResolvedValue({ _id: 'd1' });

      await deleteDesign(req, res);

      expect(mockFindByIdAndDelete).toHaveBeenCalledWith('d1');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, message: 'Design deleted.' })
      );
    });

    it('returns 500 when delete flow throws', async () => {
      const req = { params: { id: 'd1' }, user: { _id: 'u5' } };
      const res = createRes();
      mockFindById.mockRejectedValue(new Error('db fail'));

      await deleteDesign(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
