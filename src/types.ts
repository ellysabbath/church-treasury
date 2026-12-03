export type Role = "TREASURER" | "ASSISTANT" | "PASTOR" | "AUDITOR" | "DEPT_LEADER" | "BOARD" | "SECRETARY";

export type User = {
  id: string;
  username: string;
  password: string;
  name: string;
  role: Role;
};

export type Account = {
  id: string;
  name: string;
  description: string;
  isAutoSadaka?: boolean;
};

export type SabbathEntry = {
  id: string;
  churchId: string;
  date: string;
  sabbathNumber: 1 | 2 | 3 | 4 | 5;
  month: string;
  tithe: number;
  sadakaTotal: number;
  campsSEC: number;
  campsLocal: number;
  specialOfferings: { name: string; amount: number }[];
  departmentIncomes: Record<string, number>;
  receiptNo: string;
  enteredBy: string;
  approvedBy?: string;
  approvedAt?: string;
  closed: boolean;
};

export type Expense = {
  id: string;
  date: string;
  departmentId: string;
  amount: number;
  reason: string;
  requestedBy: string;
  approvedBy: string;
  voucherNo: string;
  requestId?: string;
  month: string;
  paymentMethod: "BANK" | "CASH";
};

export type BudgetTransfer = {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  reason: string;
  approvedBy: string;
  date: string;
};

export type Requisition = {
  id: string;
  date: string;
  departmentId: string;
  requestedBy: string;
  amount: number;
  reason: string;
  neededBy: string;
  attachments: {
    signedForm: boolean;
    quotations: boolean;
    invoice: boolean;
    photoOrLetter: boolean;
    boardMinutes: boolean;
  };
  status: "INASUBIRI" | "AMEKAGULIWA" | "IMEIDHINISHWA" | "IMEKATAA" | "IMELIPWA";
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  createdAt: string;
};

export type Report = {
  id: string;
  type: "FINANCIAL_STATEMENT" | "SEC_AMANA" | "DEPARTMENT";
  month: string;
  generatedAt: string;
  submitted: boolean;
  submittedAt?: string;
  payload: any;
};

export type AuditEntry = {
  id: string;
  at: string;
  user: string;
  action: string;
  entity: string;
  entityId: string;
  before?: any;
  after?: any;
};

export type Settings = {
  churchName: string;
  churchAddress: string;
  secAccount: string;
  autoSubmitDay: number;
  closeDay: number;
  treasurer: string;
  pastor: string;
  boardSecretary: string;
};

export type Budget = Record<string, Record<string, number>>;