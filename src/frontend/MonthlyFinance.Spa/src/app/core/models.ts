export interface AuthUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
}

export interface AuthSession {
  accessToken: string;
  expiresInSeconds: number;
  user: AuthUser;
}

export interface ApiErrorBody {
  errors?: string[];
}

export type BillStatus = 'Pending' | 'Partial' | 'Paid' | 'PaidWithInterest';

export interface BillCategory {
  id: number;
  name: string;
  sortOrder: number;
  isActive: boolean;
  isInvestment: boolean;
}

export interface PaymentMethod {
  id: number;
  name: string;
  isActive: boolean;
}

export interface Card {
  id: number;
  name: string;
  isActive: boolean;
}

export interface OperationType {
  id: number;
  name: string;
  isActive: boolean;
}

export interface BillTemplate {
  id: number;
  name: string;
  billCategoryId: number;
  defaultAmount: number;
  isActive: boolean;
}

export interface Catalog {
  categories: BillCategory[];
  paymentMethods: PaymentMethod[];
  templates: BillTemplate[];
  cards: Card[];
  operationTypes: OperationType[];
}

export interface UserBill {
  id: string;
  billTemplateId: number | null;
  billCategoryId: number;
  name: string;
  defaultAmount: number;
  isActive: boolean;
  notes: string | null;
  dueDay: number | null;
  institution: string | null;
  rateText: string | null;
}

export interface UserBillRequest {
  name: string;
  billCategoryId: number;
  defaultAmount: number;
  includeInCurrentMonth: boolean;
  notes?: string | null;
  dueDay?: number | null;
  institution?: string | null;
  rateText?: string | null;
}

export interface OneOffBillRequest {
  name: string;
  billCategoryId: number;
  plannedAmount: number;
  dueDay: number | null;
  notes: string | null;
}

export interface MonthTotals {
  planned: number;
  paid: number;
  due: number;
  surplus: number;
  incomePlanned: number;
  investmentPlanned: number;
  invested: number;
  withdrawn: number;
  projected: number;
}

export interface MonthSummary {
  competence: string;
  totals: MonthTotals;
}

export interface Payment {
  id: string;
  amount: number;
  paidAt: string;
  paymentMethodId: number;
  paymentMethodName: string;
  notes: string | null;
}

export interface MonthBill {
  id: string;
  userBillId: string;
  name: string;
  billCategoryId: number;
  billCategoryName: string;
  plannedAmount: number;
  previousPlannedAmount: number | null;
  paidAmount: number;
  balance: number;
  surplus: number;
  status: BillStatus;
  notes: string | null;
  userBillNotes: string | null;
  dueDate: string | null;
  payments: Payment[];
  isInvestment: boolean;
  institution: string | null;
  rateText: string | null;
  withdrawals: Withdrawal[];
  isOneOff: boolean;
}

export interface Withdrawal {
  id: string;
  amount: number;
  date: string;
  notes: string | null;
}

export interface Income {
  id: string;
  description: string;
  amount: number;
}

export interface MonthDetail {
  competence: string;
  isEditable: boolean;
  totals: MonthTotals;
  bills: MonthBill[];
  incomes: Income[];
}

export interface CategoryReportLine {
  billCategoryId: number;
  billCategoryName: string;
  planned: number;
  paid: number;
  due: number;
  surplus: number;
  isInvestment: boolean;
}

export interface PaymentRequest {
  amount: number;
  paidAt: string;
  paymentMethodId: number;
  notes: string | null;
}

export interface InvestmentLine {
  userBillId: string;
  name: string;
  institution: string | null;
  rateText: string | null;
  isActive: boolean;
  contributed: number;
  withdrawn: number;
  total: number;
  lastContribution: string | null;
}

export interface InstitutionTotal {
  institution: string;
  total: number;
}

export interface InvestmentSummary {
  competence: string | null;
  total: number;
  contributed: number;
  withdrawn: number;
  contributedThisMonth: number;
  contributedThisYear: number;
  monthlyAverage: number;
  incomeSharePercent: number | null;
  investments: InvestmentLine[];
  byInstitution: InstitutionTotal[];
  opening: number;
  openings: InvestmentOpening[];
}

export interface InvestmentOpening {
  id: string;
  name: string;
  institution: string | null;
  rateText: string | null;
  amount: number;
  date: string;
  notes: string | null;
}

export interface OpeningRequest {
  name: string;
  institution: string | null;
  rateText: string | null;
  amount: number;
  date: string;
  notes: string | null;
}
