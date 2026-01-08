
export enum AppView {
  AUTH = 'AUTH',
  ENROLLMENT = 'ENROLLMENT',
  DASHBOARD = 'DASHBOARD'
}

export interface User {
  id: string;
  name: string;
  email: string;
  isEnrolled: boolean;
  enrollmentSamples: string[]; // base64 strings
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  description: string;
  category: 'Food' | 'Transfer' | 'Bills' | 'Shopping' | 'Entertainment';
}

export interface AccountBalance {
  checking: number;
  savings: number;
}

export interface VoiceCommandResponse {
  intent: string;
  text: string;
  isSensitive: boolean;
  confidence: number;
  isVerified: boolean;
  behaviorScore: number;
  response: string;
}

export enum IntentType {
  CHECK_BALANCE = 'CHECK_BALANCE',
  VIEW_TRANSACTIONS = 'VIEW_TRANSACTIONS',
  EXPENSE_SUMMARY = 'EXPENSE_SUMMARY',
  BILL_REMINDERS = 'BILL_REMINDERS',
  TRANSFER_FUNDS = 'TRANSFER_FUNDS',
  UNKNOWN = 'UNKNOWN'
}
