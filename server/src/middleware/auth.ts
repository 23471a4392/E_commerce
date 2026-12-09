import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { db } from '../db/database';
import type { User, UserRole } from '../../../shared/types/user';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

export interface JwtTokenPayload {
  userId: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function authenticateJWT(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ success: false, message: 'Authorization header required' });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as JwtTokenPayload;
    const user = db.getUserById(decoded.userId);
    if (!user) {
      res.status(401).json({ success: false, message: 'User profile not found' });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(403).json({ success: false, message: 'Invalid or expired access token' });
  }
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwtSecret) as JwtTokenPayload;
      const user = db.getUserById(decoded.userId);
      if (user) {
        req.user = user;
      }
    } catch {
      // Ignore invalid token for guest-optional routes
    }
  }
  next();
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Access denied: requires one of [${allowedRoles.join(', ')}]`,
      });
      return;
    }
    next();
  };
}

export const requireAdmin = requireRoles('admin');
export const requireVendorOrAdmin = requireRoles('vendor', 'admin');
