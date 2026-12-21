export interface ApiUser {
  id: number;
  email: string;
  fullName: string;
  role: 'BUYER' | 'ARTISAN' | 'ADMIN';
  status: string;
  workshop: { id: number; slug: string; name: string } | null;
}

interface ApiEnvelope<T> { data: T }
interface ApiErrorBody { error?: { code?: string; message?: string } }

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Every server request goes through this function, including session handling. */
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(path, { ...options, headers, credentials: 'include' });
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Hãy kiểm tra backend đang chạy.', 0);
  }
  if (response.status === 401 && path !== '/api/auth/login') {
    window.dispatchEvent(new Event('vcraft:unauthorized'));
    window.location.hash = '#/chon-vai-tro';
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as ApiErrorBody;
    throw new ApiError(body.error?.message || `Máy chủ báo lỗi ${response.status}`, response.status, body.error?.code);
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json() as ApiEnvelope<T>;
  return body.data;
}

export const authApi = {
  login: (email: string, password: string) => apiRequest<ApiUser>('/api/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password }),
  }),
  registerBuyer: (fullName: string, email: string, password: string) => apiRequest<ApiUser>('/api/auth/register', {
    method: 'POST', body: JSON.stringify({ fullName, email, password, role: 'BUYER' }),
  }),
  me: () => apiRequest<ApiUser>('/api/auth/me'),
  logout: () => apiRequest<void>('/api/auth/logout', { method: 'POST' }),
};
