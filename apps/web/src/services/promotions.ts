import { apiFetch } from './api';

export interface PromotionItem {
  id: string;
  code: string;
  title: string;
  description: string;
  type: string;
  bonusAmountKobo: number;
  minDepositKobo: number;
  endsAt: string;
  terms: string;
  claimed: boolean;
}

export async function fetchPromotions() {
  return apiFetch<PromotionItem[]>('/promotions', { auth: true });
}

export async function claimPromotion(code: string) {
  return apiFetch('/promotions/claim', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ code }),
  });
}

export async function fetchReferrals() {
  return apiFetch<{
    referralCode: string;
    referrals: Array<{ id: string; bonusKobo: number; status: string; createdAt: string; referredUser: { fullName: string } }>;
  }>('/promotions/referrals', { auth: true });
}

export async function fetchFaq() {
  return apiFetch<Array<{ id: string; category: string; question: string; answer: string }>>(
    '/support/faq',
  );
}

export async function fetchTickets() {
  return apiFetch<
    Array<{
      id: string;
      reference: string;
      category: string;
      subject: string;
      status: string;
      priority: string;
      createdAt: string;
      messages: Array<{ id: string; senderType: string; senderName: string; body: string; createdAt: string }>;
    }>
  >('/support/tickets', { auth: true });
}

export async function createTicket(payload: {
  category: string;
  subject: string;
  message: string;
  priority?: string;
}) {
  return apiFetch('/support/tickets', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function replyTicket(ticketId: string, body: string) {
  return apiFetch(`/support/tickets/${ticketId}/messages`, {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ body }),
  });
}
