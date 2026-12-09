import { Response } from 'express';
import { AuthService } from '../services/authService';
import { AuthenticatedRequest } from '../middleware/auth';
import { UnauthorizedError, ValidationError } from '../../../shared/errors/AppError';

export async function register(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { name, email, password } = req.body || {};
  const result = await AuthService.registerUser({ name, email, password });
  res.status(201).json({ success: true, data: result });
}

export async function login(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { email, password } = req.body || {};
  const result = await AuthService.loginUser(email, password);
  res.json({ success: true, data: result });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Not authenticated');
  res.json({ success: true, data: req.user });
}

export async function updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Not authenticated');
  const { name, phone, avatarUrl, addresses } = req.body || {};
  const updated = AuthService.updateProfile(req.user.id, { name, phone, avatarUrl, addresses });
  res.json({ success: true, data: updated });
}

export async function addAddress(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Not authenticated');
  const { address, makeDefault } = req.body || {};
  const updated = AuthService.addAddress(req.user.id, address || req.body, Boolean(makeDefault));
  res.status(201).json({ success: true, data: updated });
}

export async function removeAddress(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Not authenticated');
  const idx = Number(req.params.index);
  if (!Number.isInteger(idx)) throw new ValidationError('Valid address index is required.');
  const updated = AuthService.removeAddress(req.user.id, idx);
  res.json({ success: true, data: updated });
}

export async function toggleWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Not authenticated');
  const { productId } = req.body || {};
  const wishlist = AuthService.toggleWishlist(req.user.id, productId);
  res.json({ success: true, data: wishlist });
}

export async function changePassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Not authenticated');
  const { currentPassword, newPassword } = req.body || {};
  await AuthService.changePassword(req.user.id, currentPassword, newPassword);
  res.json({ success: true, message: 'Password updated successfully' });
}
