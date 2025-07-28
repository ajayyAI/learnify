import { UseGuards, applyDecorators } from '@nestjs/common';
import { AdminGuard } from '../guards/admin.guard';

/**
 * AdminOnly decorator - Applies admin-only access control to controllers or methods
 *
 * This decorator provides a clean way to protect admin routes by:
 * - Applying the AdminGuard automatically
 * - Enforcing admin role requirements
 * - Working with existing authentication flow
 *
 * Usage:
 * @AdminOnly()
 * @Controller('admin/users')
 * export class AdminUsersController { ... }
 *
 * Or on specific methods:
 * @AdminOnly()
 * @Get('sensitive-data')
 * getSensitiveData() { ... }
 */
export const AdminOnly = () => applyDecorators(UseGuards(AdminGuard));
