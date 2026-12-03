import { ForbiddenException } from '@nestjs/common';
import { AuthenticatedUser } from './authenticated-user';

/** Roles allowed to see the performance report of the members (US18). */
export const REPORT_MANAGERS = ['ADMIN', 'PMO_LEAD', 'PROJECT_MANAGER'];

export function ensureRole(user: AuthenticatedUser, roles: string[]): void {
  if (!roles.includes(user.role)) throw new ForbiddenException(`This operation requires one of the roles: ${roles.join(', ')}.`);
}
