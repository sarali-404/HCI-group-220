import { beforeEach, describe, expect, it, vi } from 'vitest';

let requestInterceptor;
const mockPost = vi.fn();
const mockGet = vi.fn();
const mockPut = vi.fn();
const mockDelete = vi.fn();

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      post: mockPost,
      get: mockGet,
      put: mockPut,
      delete: mockDelete,
      interceptors: {
        request: {
          use: vi.fn((fn) => {
            requestInterceptor = fn;
          }),
        },
      },
    })),
  },
}));

describe('api service', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    localStorage.clear();
    requestInterceptor = undefined;
  });

  it('adds Authorization header when token exists', async () => {
    localStorage.setItem('token', 'abc123');
    await import('../api');

    const next = requestInterceptor({ headers: {} });
    expect(next.headers.Authorization).toBe('Bearer abc123');
  });

  it('does not add Authorization when token is absent', async () => {
    await import('../api');

    const config = { headers: {} };
    const next = requestInterceptor(config);
    expect(next.headers.Authorization).toBeUndefined();
  });

  it('maps auth requests to expected routes and payloads', async () => {
    const { loginUser, registerUser, getMe } = await import('../api');

    loginUser('test@site.com', 'pw123456');
    registerUser('new@site.com', 'pw654321');
    getMe();

    expect(mockPost).toHaveBeenCalledWith('/auth/login', {
      email: 'test@site.com',
      password: 'pw123456',
    });
    expect(mockPost).toHaveBeenCalledWith('/auth/register', {
      email: 'new@site.com',
      password: 'pw654321',
    });
    expect(mockGet).toHaveBeenCalledWith('/auth/me');
  });

  it('maps design and furniture requests to expected routes', async () => {
    const {
      getFurniture,
      getUserDesigns,
      getDesignById,
      createDesign,
      updateDesign,
      deleteDesign,
    } = await import('../api');

    const payload = { name: 'Test Design' };
    getFurniture();
    getUserDesigns();
    getDesignById('design-1');
    createDesign(payload);
    updateDesign('design-2', payload);
    deleteDesign('design-3');

    expect(mockGet).toHaveBeenCalledWith('/furniture');
    expect(mockGet).toHaveBeenCalledWith('/designs');
    expect(mockGet).toHaveBeenCalledWith('/designs/design-1');
    expect(mockPost).toHaveBeenCalledWith('/designs', payload);
    expect(mockPut).toHaveBeenCalledWith('/designs/design-2', payload);
    expect(mockDelete).toHaveBeenCalledWith('/designs/design-3');
  });
});
