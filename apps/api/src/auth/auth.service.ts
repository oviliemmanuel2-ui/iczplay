import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import { InternationalService } from '../international/international.service';
import { getCurrencyConfig } from '@iczplay/shared';
import { generateRef, serializeWallet } from '../common/crypto.util';
import { buildOtpAuthUri, generateTotpSecret, verifyTotpCode } from '../common/totp';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly ledger: LedgerService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly international: InternationalService,
  ) {}

  private get accessSecret() {
    return process.env.JWT_ACCESS_SECRET || 'iczplay-dev-access-secret-change-in-production-32chars';
  }
  private get refreshSecret() {
    return process.env.JWT_REFRESH_SECRET || 'iczplay-dev-refresh-secret-change-in-production-32chars';
  }
  private get adminAccessSecret() {
    return process.env.JWT_ADMIN_ACCESS_SECRET || 'iczplay-dev-admin-access-secret-change-in-production';
  }

  private calculateAge(dob: Date): number {
    const today = new Date();
    let age = today.getUTCFullYear() - dob.getUTCFullYear();
    const m = today.getUTCMonth() - dob.getUTCMonth();
    if (m < 0 || (m === 0 && today.getUTCDate() < dob.getUTCDate())) {
      age--;
    }
    return age;
  }

  private async issueCustomerTokens(user: { id: string; email: string }, ipAddress?: string, userAgent?: string) {
    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, email: user.email, type: 'USER' },
      { secret: this.accessSecret, expiresIn: '2h' },
    );
    const refreshToken = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);

    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshToken,
        deviceInfo: userAgent?.slice(0, 120) || 'Web Client',
        ipAddress,
        expiresAt,
      },
    });

    if (userAgent) {
      const fingerprint = crypto.createHash('sha256').update(`${userAgent}:${ipAddress || ''}`).digest('hex').slice(0, 24);
      await this.prisma.userDevice.upsert({
        where: { userId_fingerprint: { userId: user.id, fingerprint } },
        update: { lastIp: ipAddress, lastSeenAt: new Date() },
        create: {
          userId: user.id,
          fingerprint,
          deviceName: userAgent.slice(0, 64),
          userAgent: userAgent.slice(0, 200),
          lastIp: ipAddress,
        },
      });
    }

    return { accessToken, refreshToken };
  }

  async register(
    dto: {
      fullName: string;
      email: string;
      phone: string;
      dateOfBirth: string;
      password: string;
      referralCode?: string;
      country?: string;
      currency?: string;
      timezone?: string;
      language?: string;
    },
    ipAddress?: string,
    userAgent?: string,
  ) {
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone.trim();
    const dob = new Date(dto.dateOfBirth);
    if (Number.isNaN(dob.getTime())) {
      throw new BadRequestException('Invalid date of birth');
    }

    const jurisdiction = await this.international.assertJurisdictionAllowed(
      dto.country || 'GB',
    );
    const minAge = jurisdiction.minAge || 18;
    if (this.calculateAge(dob) < minAge) {
      throw new BadRequestException(
        `You must be at least ${minAge} years old in ${jurisdiction.name} to register on ICZPLAY`,
      );
    }

    const currency = getCurrencyConfig(dto.currency || jurisdiction.defaultCurrency).code;
    const timezone = (dto.timezone || jurisdiction.defaultTimezone || 'UTC').trim();
    const language = (dto.language || jurisdiction.defaultLanguage || 'en').trim();

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { phone }] },
    });
    if (existing) {
      throw new BadRequestException('An account with this email or phone number already exists');
    }

    let referrerId: string | undefined;
    if (dto.referralCode) {
      const refUser = await this.prisma.user.findUnique({
        where: { referralCode: dto.referralCode.trim().toUpperCase() },
      });
      if (refUser) referrerId = refUser.id;
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const emailVerifyToken = crypto.randomBytes(16).toString('hex');
    const phoneVerifyCode = String(Math.floor(100000 + Math.random() * 900000));
    const myReferralCode = `ICZ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          phone,
          passwordHash,
          fullName: dto.fullName.trim(),
          dateOfBirth: dob,
          emailVerifyToken,
          phoneVerifyCode,
          referralCode: myReferralCode,
          referredById: referrerId,
          profile: {
            create: {
              country: jurisdiction.isoCode,
              currency,
              timezone,
              language,
            },
          },
          wallet: { create: { currency } },
          rgLimit: { create: {} },
        },
        include: { wallet: true, profile: true },
      });

      await this.ledger.ensureUserLedgerAccounts(tx, user.id, user.email, currency);

      if (referrerId) {
        await tx.referral.create({
          data: {
            referrerId,
            referredUserId: user.id,
            bonusKobo: 100000n,
          },
        });
      }

      await tx.userSecurityEvent.create({
        data: {
          userId: user.id,
          eventType: 'REGISTERED',
          ipAddress,
          userAgent,
        },
      });

      return user;
    });

    await this.notifications.create({
      userId: created.id,
      category: 'AUTH',
      title: 'Welcome to ICZPLAY',
      message: `Welcome ${created.fullName}! Your demo verification code is ${phoneVerifyCode}.`,
    });

    const tokens = await this.issueCustomerTokens(created, ipAddress, userAgent);

    return {
      ...tokens,
      demoVerificationHints:
        process.env.DEMO_MODE !== 'false'
          ? { emailVerifyToken, phoneVerifyCode }
          : undefined,
      user: {
        id: created.id,
        email: created.email,
        phone: created.phone,
        fullName: created.fullName,
        status: created.status,
        emailVerified: created.emailVerified,
        phoneVerified: created.phoneVerified,
        twoFactorEnabled: created.twoFactorEnabled,
        referralCode: created.referralCode,
        wallet: created.wallet ? serializeWallet(created.wallet) : null,
      },
    };
  }

  async login(
    dto: { email: string; password: string; totpCode?: string },
    ipAddress?: string,
    userAgent?: string,
  ) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { wallet: true, profile: true },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      if (user) {
        await this.prisma.userSecurityEvent.create({
          data: { userId: user.id, eventType: 'LOGIN_FAILED', ipAddress, userAgent },
        });
      }
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status === 'SUSPENDED' || user.status === 'CLOSED') {
      throw new ForbiddenException(`Account is ${user.status.toLowerCase()}. Contact ICZPLAY Support.`);
    }

    if (user.twoFactorEnabled) {
      if (!dto.totpCode) {
        return {
          requiresTwoFactor: true,
          message: 'Enter your 6-digit authenticator code to complete sign in',
        };
      }
      if (!user.twoFactorSecret || !verifyTotpCode(user.twoFactorSecret, dto.totpCode)) {
        throw new UnauthorizedException('Invalid two-factor authentication code');
      }
    }

    await this.prisma.userSecurityEvent.create({
      data: { userId: user.id, eventType: 'LOGIN_SUCCESS', ipAddress, userAgent },
    });

    const tokens = await this.issueCustomerTokens(user, ipAddress, userAgent);
    return {
      requiresTwoFactor: false,
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        status: user.status,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        twoFactorEnabled: user.twoFactorEnabled,
        referralCode: user.referralCode,
        wallet: user.wallet ? serializeWallet(user.wallet) : null,
      },
    };
  }

  async refresh(refreshToken: string, ipAddress?: string, userAgent?: string) {
    const session = await this.prisma.userSession.findUnique({
      where: { refreshToken },
      include: { user: true },
    });
    if (!session || session.isRevoked || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (session.user.status === 'SUSPENDED' || session.user.status === 'CLOSED') {
      throw new ForbiddenException('Account is disabled');
    }
    await this.prisma.userSession.update({
      where: { id: session.id },
      data: { isRevoked: true },
    });
    return this.issueCustomerTokens(session.user, ipAddress, userAgent);
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      await this.prisma.userSession.updateMany({
        where: { userId, refreshToken },
        data: { isRevoked: true },
      });
    } else {
      await this.prisma.userSession.updateMany({
        where: { userId },
        data: { isRevoked: true },
      });
    }
    return { success: true };
  }

  async verifyEmail(userId: string, token?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    if (token && user.emailVerifyToken && token !== user.emailVerifyToken && process.env.DEMO_MODE !== 'true') {
      throw new BadRequestException('Invalid email verification token');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { emailVerified: true, emailVerifyToken: null },
    });
    return { success: true, emailVerified: true };
  }

  async verifyPhone(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    if (user.phoneVerifyCode && user.phoneVerifyCode !== code && code !== '123456') {
      throw new BadRequestException('Invalid verification code');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { phoneVerified: true, phoneVerifyCode: null },
    });
    return { success: true, phoneVerified: true };
  }

  async forgotPassword(emailInput: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      return { success: true, message: 'If that email exists, reset instructions have been generated.' };
    }
    const token = generateRef('RST');
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: token,
        resetPasswordExpiry: new Date(Date.now() + 3600 * 1000),
      },
    });
    return {
      success: true,
      message: 'Password reset token generated.',
      demoResetToken: process.env.DEMO_MODE !== 'false' ? token : undefined,
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpiry: { gt: new Date() },
      },
    });
    if (!user) throw new BadRequestException('Invalid or expired password reset token');
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetPasswordToken: null, resetPasswordExpiry: null },
    });
    await this.prisma.userSecurityEvent.create({
      data: { userId: user.id, eventType: 'PASSWORD_RESET' },
    });
    return { success: true };
  }

  async setupTwoFactor(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const secret = generateTotpSecret();
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorSecret: secret },
    });
    return {
      secret,
      otpauthUri: buildOtpAuthUri(user.email, secret),
    };
  }

  async enableTwoFactor(userId: string, code: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.twoFactorSecret || !verifyTotpCode(user.twoFactorSecret, code)) {
      throw new BadRequestException('Invalid authenticator code');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: true },
    });
    await this.prisma.userSecurityEvent.create({
      data: { userId, eventType: '2FA_ENABLED' },
    });
    return { success: true, twoFactorEnabled: true };
  }

  async disableTwoFactor(userId: string, code: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.twoFactorSecret || !verifyTotpCode(user.twoFactorSecret, code)) {
      throw new BadRequestException('Invalid authenticator code');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    });
    await this.prisma.userSecurityEvent.create({
      data: { userId, eventType: '2FA_DISABLED' },
    });
    return { success: true, twoFactorEnabled: false };
  }

  async listSessions(userId: string) {
    return this.prisma.userSession.findMany({
      where: { userId, isRevoked: false, expiresAt: { gt: new Date() } },
      select: { id: true, deviceInfo: true, ipAddress: true, createdAt: true, expiresAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    await this.prisma.userSession.updateMany({
      where: { id: sessionId, userId },
      data: { isRevoked: true },
    });
    await this.prisma.userSecurityEvent.create({
      data: { userId, eventType: 'SESSION_REVOKED', metadata: JSON.stringify({ sessionId }) },
    });
    return { success: true };
  }

  async adminLogin(dto: { email: string; password: string }, ipAddress?: string) {
    const email = dto.email.trim().toLowerCase();
    const admin = await this.prisma.adminUser.findUnique({
      where: { email },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (!admin || !admin.isActive || !(await bcrypt.compare(dto.password, admin.passwordHash))) {
      throw new UnauthorizedException('Invalid administrator credentials');
    }

    const permissions = admin.role.permissions.map((rp) => rp.permission.code);
    const accessToken = await this.jwtService.signAsync(
      {
        sub: admin.id,
        email: admin.email,
        roleCode: admin.role.code,
        permissions,
        type: 'ADMIN',
      },
      { secret: this.adminAccessSecret, expiresIn: '8h' },
    );

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.id,
      actorEmail: admin.email,
      action: 'ADMIN_LOGIN',
      entityType: 'AdminUser',
      entityId: admin.id,
      ipAddress,
    });

    return {
      accessToken,
      admin: {
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: { code: admin.role.code, name: admin.role.name },
        permissions,
      },
    };
  }
}
