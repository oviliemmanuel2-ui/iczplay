import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class KycService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async getMyVerifications(userId: string) {
    return this.prisma.userVerification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async submit(
    userId: string,
    dto: {
      documentType: string;
      documentNumber: string;
      fullNameOnDoc: string;
      dateOfBirth: string;
    },
  ) {
    const dob = new Date(dto.dateOfBirth);
    if (Number.isNaN(dob.getTime())) {
      throw new BadRequestException('Invalid date of birth');
    }

    const pending = await this.prisma.userVerification.findFirst({
      where: { userId, status: 'PENDING' },
    });
    if (pending) {
      throw new BadRequestException('You already have a KYC submission pending review');
    }

    const record = await this.prisma.userVerification.create({
      data: {
        userId,
        documentType: dto.documentType,
        documentNumber: dto.documentNumber.trim(),
        fullNameOnDoc: dto.fullNameOnDoc.trim(),
        dateOfBirth: dob,
        status: 'PENDING',
      },
    });

    await this.prisma.userSecurityEvent.create({
      data: {
        userId,
        eventType: 'KYC_SUBMITTED',
        metadata: JSON.stringify({ verificationId: record.id, documentType: dto.documentType }),
      },
    });

    await this.notifications.create({
      userId,
      category: 'KYC',
      title: 'KYC Verification Submitted',
      message: `Your ${dto.documentType} verification has been received and is queued for compliance review.`,
    });

    return record;
  }
}
