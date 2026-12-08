import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

export const PERMISSIONS_KEY = 'icz_permissions';
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export interface JwtUserPayload {
  sub: string;
  email: string;
  type: 'USER';
}

export interface JwtAdminPayload {
  sub: string;
  email: string;
  roleCode: string;
  permissions: string[];
  type: 'ADMIN';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers?.authorization as string | undefined;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }
    const token = authHeader.slice(7);
    try {
      const payload = await this.jwtService.verifyAsync<JwtUserPayload>(token, {
        secret: process.env.JWT_ACCESS_SECRET || 'iczplay-dev-access-secret-change-in-production-32chars',
      });
      if (payload.type !== 'USER') {
        throw new UnauthorizedException('Invalid customer token');
      }
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}

@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers?.authorization as string | undefined;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      try {
        const payload = await this.jwtService.verifyAsync<JwtUserPayload>(token, {
          secret: process.env.JWT_ACCESS_SECRET || 'iczplay-dev-access-secret-change-in-production-32chars',
        });
        if (payload.type === 'USER') req.user = payload;
      } catch {
        // optional
      }
    }
    return true;
  }
}

@Injectable()
export class AdminJwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers?.authorization as string | undefined;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing admin bearer token');
    }
    const token = authHeader.slice(7);
    try {
      const payload = await this.jwtService.verifyAsync<JwtAdminPayload>(token, {
        secret:
          process.env.JWT_ADMIN_ACCESS_SECRET ||
          'iczplay-dev-admin-access-secret-change-in-production',
      });
      if (payload.type !== 'ADMIN') {
        throw new UnauthorizedException('Invalid admin token');
      }
      req.admin = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired admin token');
    }
  }
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;
    const req = context.switchToHttp().getRequest();
    const admin = req.admin as JwtAdminPayload | undefined;
    if (!admin) throw new UnauthorizedException('Admin context missing');
    if (admin.roleCode === 'SUPER_ADMIN') return true;
    const hasAll = required.every((p) => admin.permissions?.includes(p));
    if (!hasAll) {
      throw new ForbiddenException(`Missing required permission(s): ${required.join(', ')}`);
    }
    return true;
  }
}
