import type { Request } from 'express';
import type { AuthUser, UserRole } from '@gather/shared';

export const SESSION_COOKIE_NAME = 'gather_session';
export const CSRF_COOKIE_NAME = 'gather_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export interface AuthContext {
  sessionId: string;
  user: AuthUser;
  activeOrganizationId: string | null;
  activeRole: UserRole | null;
}

export interface AuthenticatedRequest extends Request {
  auth: AuthContext;
}
