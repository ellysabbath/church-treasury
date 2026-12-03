export type Role =
  | "MTAa_PASTOR"
  | "TREASURER"
  | "ASSISTANT"
  | "PASTOR"
  | "AUDITOR"
  | "DEPT_LEADER"
  | "BOARD"
  | "SECRETARY";

export type UserStatus = "ACTIVE" | "INACTIVE" | "PENDING";

export type Church = {
  id: string;
  name: string;
  code: string;
  address: string;
  mtaaId: string;
  phone?: string;
  email?: string;
  secAccount: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  updatedAt: string;
};

export type Mtaa = {
  id: string;
  name: string;
  district: string;
  leaderUserId: string;
  createdAt: string;
};

export type User = {
  id: string;
  username: string;
  password: string;
  name: string;
  role: Role;
  churchId?: string;
  email: string;
  phone: string;
  address: string;
  baptized: boolean;
  baptismDate?: string;
  profilePicture?: string;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  notes?: string;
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
  churchId: string;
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
  churchId: string;
  fromId: string;
  toId: string;
  amount: number;
  reason: string;
  approvedBy: string;
  date: string;
};

export type Requisition = {
  id: string;
  churchId: string;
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
  churchId: string;
  type: "FINANCIAL_STATEMENT" | "SEC_AMANA" | "DEPARTMENT" | "MTAA_COMBINED";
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
  churchId?: string;
  action: string;
  entity: string;
  entityId: string;
  before?: any;
  after?: any;
};

export type Settings = {
  mtaaName: string;
  district: string;
  autoSubmitDay: number;
  closeDay: number;
};

export type Budget = Record<string, Record<string, number>>;