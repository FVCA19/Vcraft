// Controller /api/auth/*: đọc request, gọi service, quản lý phiên và trả response.
import * as authService from './auth.service.js';
import { ok, created, noContent } from '../../utils/response.js';
import { startSession, endSession } from '../../utils/session.js';

export async function register(req, res) {
  const user = await authService.register(req.validated.body);
  await startSession(req, user); // đăng ký xong là đăng nhập luôn (hợp đồng API)
  created(res, user);
}

export async function login(req, res) {
  const user = await authService.login(req.validated.body);
  await startSession(req, user);
  ok(res, user);
}

export async function logout(req, res) {
  await endSession(req, res);
  noContent(res);
}

export async function me(req, res) {
  ok(res, await authService.getUserProfile(req.user.id));
}
