export interface ApiUser {
  id: number;
  email: string;
  fullName: string;
  role: 'BUYER' | 'ARTISAN' | 'ADMIN';
  status: string;
  phone?: string | null;
  avatarUrl?: string | null;
  workshop: { id: number; slug: string; name: string } | null;
  mustChangePassword: boolean;
}

interface ApiEnvelope<T> { data: T; meta?: { page: number; limit: number; total: number } }
interface ApiErrorBody { error?: { code?: string; message?: string; details?: { field: string; message: string }[] } }

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string, public details?: { field: string; message: string }[]) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Every server request goes through this function, including session handling. */
async function requestEnvelope<T>(path: string, options: RequestInit = {}): Promise<ApiEnvelope<T>> {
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
    window.dispatchEvent(new Event('vcraft:login-required'));
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as ApiErrorBody;
    if (response.status === 403 && body.error?.code === 'PASSWORD_CHANGE_REQUIRED') {
      window.dispatchEvent(new Event('vcraft:password-change-required'));
    }
    throw new ApiError(body.error?.message || `Máy chủ báo lỗi ${response.status}`, response.status, body.error?.code, body.error?.details);
  }
  if (response.status === 204) return { data: undefined as T };
  const body = await response.json() as ApiEnvelope<T>;
  return body;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  return (await requestEnvelope<T>(path, options)).data;
}

export async function apiPage<T>(path: string): Promise<{ data: T[]; meta: { page: number; limit: number; total: number } }> {
  const body = await requestEnvelope<T[]>(path);
  if (!body.meta) throw new ApiError('Máy chủ không trả thông tin phân trang.', 0);
  return { data: body.data, meta: body.meta };
}

/** OpenAPI limits list responses to 50 items per page. */
export async function apiAllPages<T>(path: string): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; ; page += 1) {
    const separator = path.includes('?') ? '&' : '?';
    const batch = await apiRequest<T[]>(`${path}${separator}limit=50&page=${page}`);
    all.push(...batch);
    if (batch.length < 50) return all;
  }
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

export const meApi = {
  update: (input: { fullName?: string; phone?: string | null; avatarImageId?: number | null }) => apiRequest<ApiUser>('/api/me', { method: 'PATCH', body: JSON.stringify(input) }),
  changePassword: (currentPassword: string, newPassword: string) => apiRequest<void>('/api/me/password', {
    method: 'POST', body: JSON.stringify({ currentPassword, newPassword }),
  }),
};

export interface ArtisanCreated {
  user: ApiUser;
  workshop: { id: number; slug: string; name: string };
  temporaryPassword: string;
}

export const adminApi = {
  createArtisan: (input: { email: string; fullName: string; phone?: string; workshopName: string; address: string }) =>
    apiRequest<ArtisanCreated>('/api/admin/artisans', { method: 'POST', body: JSON.stringify(input) }),
};
