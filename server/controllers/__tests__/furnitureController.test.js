import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockFind = vi.fn();

vi.mock('../../models/Furniture.js', () => ({
  default: {
    find: (...args) => mockFind(...args),
  },
}));

import { getAllFurniture } from '../furnitureController.js';

const createRes = () => {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
};

describe('furnitureController unit tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns grouped furniture by category', async () => {
    const req = {};
    const res = createRes();
    const furniture = [
      { _id: '1', category: 'Chairs', name: 'Office Chair' },
      { _id: '2', category: 'Tables', name: 'Coffee Table' },
      { _id: '3', category: 'Chairs', name: 'Dining Chair' },
    ];

    const sortMock = vi.fn().mockResolvedValue(furniture);
    mockFind.mockReturnValue({ sort: sortMock });

    await getAllFurniture(req, res);

    expect(mockFind).toHaveBeenCalledWith({});
    expect(sortMock).toHaveBeenCalledWith({ category: 1, name: 1 });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        furniture: {
          Chairs: [furniture[0], furniture[2]],
          Tables: [furniture[1]],
        },
      })
    );
  });

  it('returns 500 when query throws', async () => {
    const req = {};
    const res = createRes();

    const sortMock = vi.fn().mockRejectedValue(new Error('db fail'));
    mockFind.mockReturnValue({ sort: sortMock });

    await getAllFurniture(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: 'Server error.' })
    );
  });
});
