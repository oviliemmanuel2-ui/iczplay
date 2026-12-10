import { apiFetch } from './api';
import { WalletSummary } from './auth';

export interface LedgerEntryItem {
  id: string;
  reference: string;
  type: string;
  description: string;
  accountCode: string;
  direction: string;
  amountKobo: number;
  isDemo: boolean;
  createdAt: string;
}

export interface BankAccountItem {
  id: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  isVerified: boolean;
  isPrimary: boolean;
}

export interface DepositItem {
  id: string;
  reference: string;
  providerCode: string;
  method: string;
  amountKobo: number;
  currency?: string;
  status: string;
  isDemo: boolean;
  createdAt: string;
}

export interface WithdrawalItem {
  id: string;
  reference: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  amountKobo: number;
  currency?: string;
  status: string;
  rejectionReason?: string;
  createdAt: string;
}

export async function fetchWallet() {
  return apiFetch<WalletSummary>('/wallet', { auth: true });
}

export async function fetchWalletTransactions(type?: string) {
  const qs = type ? `?type=${encodeURIComponent(type)}` : '';
  return apiFetch<LedgerEntryItem[]>(`/wallet/transactions${qs}`, { auth: true });
}

export async function fetchBankAccounts() {
  return apiFetch<BankAccountItem[]>('/wallet/bank-accounts', { auth: true });
}

export async function addBankAccount(payload: {
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
}) {
  return apiFetch<BankAccountItem>('/wallet/bank-accounts', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function deleteBankAccount(id: string) {
  return apiFetch('/wallet/bank-accounts/' + id, { method: 'DELETE', auth: true });
}

export async function initiateDeposit(payload: {
  amountKobo: number;
  providerCode?: string;
  method?: string;
}) {
  return apiFetch<{ deposit: DepositItem; demoCheckout: unknown }>('/deposits/initiate', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function confirmDemoDeposit(reference: string) {
  return apiFetch<{ status: string; wallet: WalletSummary }>('/deposits/demo-confirm', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ reference }),
  });
}

export async function fetchDeposits() {
  return apiFetch<DepositItem[]>('/deposits', { auth: true });
}

export async function requestWithdrawal(payload: { amountKobo: number; bankAccountId: string }) {
  return apiFetch<{ withdrawal: WithdrawalItem; wallet: WalletSummary }>('/withdrawals', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function fetchWithdrawals() {
  return apiFetch<WithdrawalItem[]>('/withdrawals', { auth: true });
}

export interface PaymentMethodItem {
  code: string;
  name: string;
  category: string;
  providerCode: string;
  currencies: string[];
  feeBps: number;
  minAmountMinor: number;
  maxAmountMinor: number;
  requiresCryptoLicense: boolean;
  isDemoSupported: boolean;
}

export interface EligiblePaymentMethodsResponse {
  country: string;
  currency: string | null;
  jurisdictionStatus: string;
  realMoneyAllowed: boolean;
  regulatoryNote: string;
  methods: PaymentMethodItem[];
}

export async function fetchEligiblePaymentMethods(country?: string, currency?: string) {
  const sp = new URLSearchParams();
  if (country) sp.set('country', country);
  if (currency) sp.set('currency', currency);
  const qs = sp.toString();
  return apiFetch<EligiblePaymentMethodsResponse>(`/payments/methods${qs ? `?${qs}` : ''}`);
}
