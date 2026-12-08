import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateRef } from '../common/crypto.util';

const FAQ_ITEMS = [
  {
    id: 'faq-1',
    category: 'Demo Mode & Licensing',
    question: 'Why does ICZPLAY operate in Demo Mode?',
    answer:
      'ICZPLAY is currently in Demo Mode using virtual NGN (₦) balances and simulated payment/sports feeds until all Nigerian regulatory licenses, state gaming approvals, and commercial payment approvals are completed.',
  },
  {
    id: 'faq-2',
    category: 'Betting Engine',
    question: 'How are accumulators and potential payouts calculated?',
    answer:
      'Combined odds are computed by multiplying each selection decimal odds using exact integer arithmetic, multiplied by your stake. If a leg is voided, your accumulator recalculates using the remaining valid legs.',
  },
  {
    id: 'faq-3',
    category: 'Wallet & Ledger',
    question: 'How does ICZPLAY protect my wallet balance?',
    answer:
      'All wallet operations run on a proprietary double-entry financial ledger on the backend. Bet stakes and pending withdrawals move funds into Reserved Balance until settled or finalized.',
  },
  {
    id: 'faq-4',
    category: 'Responsible Gambling',
    question: 'How do I set deposit limits or self-exclude?',
    answer:
      'Visit Account -> Responsible Gambling to configure daily/weekly/monthly deposit or stake limits, activate a cool-off timeout, or request temporary/permanent self-exclusion.',
  },
];

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService) {}

  getFaq() {
    return FAQ_ITEMS;
  }

  async listTickets(userId: string) {
    return this.prisma.supportTicket.findMany({
      where: { userId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createTicket(
    userId: string,
    dto: { category: string; subject: string; message: string; priority?: string },
  ) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const reference = generateRef('TKT');
    return this.prisma.supportTicket.create({
      data: {
        reference,
        userId,
        category: dto.category,
        subject: dto.subject.trim(),
        priority: dto.priority || 'NORMAL',
        status: 'OPEN',
        messages: {
          create: {
            senderType: 'USER',
            senderId: userId,
            senderName: user.fullName,
            body: dto.message.trim(),
          },
        },
      },
      include: { messages: true },
    });
  }

  async getTicket(userId: string, id: string) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!ticket) throw new NotFoundException('Support ticket not found');
    return ticket;
  }

  async addUserMessage(userId: string, ticketId: string, body: string) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, userId },
    });
    if (!ticket) throw new NotFoundException('Support ticket not found');
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });

    const msg = await this.prisma.supportMessage.create({
      data: {
        ticketId,
        senderType: 'USER',
        senderId: userId,
        senderName: user.fullName,
        body: body.trim(),
      },
    });
    await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status: ticket.status === 'RESOLVED' ? 'OPEN' : ticket.status },
    });
    return msg;
  }
}
