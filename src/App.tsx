import { Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import Layout from "./components/Layout";
import { ensureChurches } from "./lib/churches";
import { autoBackupWeekly } from "./lib/backup";

// ===== PUBLIC (bila Layout) =====
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

// ===== CORE =====
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Search from "./pages/Search";
import About from "./pages/settings/About";
import SettingsPage from "./pages/settings/Settings";

// ===== MULTI-CHURCH =====
import Churches from "./pages/churches/Churches";
import MtaaDashboard from "./pages/mtaa/MtaaDashboard";

// ===== ENTRIES =====
import SabbathEntries from "./pages/entries/SabbathEntries";
import EntryNew from "./pages/entries/EntryNew";
import EntryDetail from "./pages/entries/EntryDetail";
import EntryHistory from "./pages/entries/EntryHistory";

// ===== SEC =====
import SecOverview from "./pages/sec/SecOverview";
import SecSubmissions from "./pages/sec/SecSubmissions";
import SecSpecialOfferings from "./pages/sec/SecSpecialOfferings";

// ===== CHURCH =====
import AccountsOverview from "./pages/church/AccountsOverview";
import AccountDetail from "./pages/church/AccountDetail";
import Expenses from "./pages/church/Expenses";
import ExpenseNew from "./pages/church/ExpenseNew";
import BankCash from "./pages/church/BankCash";

// ===== STATEMENTS (sahihi: pages/statements) =====
import FinancialStatement from "./statements/FinancialStatement";
import Comparisons from "./statements/Comparisons";
import PrintStatement from "./statements/PrintStatement";

// ===== REPORTS =====
import SecMonthlyReport from "./pages/reports/SecMonthlyReport";
import Reminders from "./pages/reports/Reminders";
import ReportsArchive from "./pages/reports/ReportsArchive";
import DepartmentReports from "./pages/reports/DepartmentReports";

// ===== REQUISITIONS =====
import RequisitionList from "./pages/requisitions/RequisitionList";
import RequisitionNew from "./pages/requisitions/RequisitionNew";
import RequisitionDetail from "./pages/requisitions/RequisitionDetail";
import RequisitionAttachments from "./pages/requisitions/RequisitionAttachments";

// ===== BUDGET =====
import BudgetList from "./pages/budget/BudgetList";
import BudgetNew from "./pages/budget/BudgetNew";
import BudgetMonthlySplit from "./pages/budget/BudgetMonthlySplit";
import BudgetTracking from "./pages/budget/BudgetTracking";
import BudgetTransfers from "./pages/budget/BudgetTransfers";

// ===== USERS & SECURITY =====
import Users from "./pages/users/Users";
import Permissions from "./pages/users/Permissions";
import AuditLog from "./pages/security/AuditLog";
import Backup from "./pages/security/Backup";
import DepartmentManagement from "./pages/churches/DepartmentManagement";

export default function App() {
  useEffect(() => {
    ensureChurches();
    autoBackupWeekly();
  }, []);

  return (
    <Routes>
      {/* ===== PUBLIC — BILA SIDEBAR ===== */}
      <Route path="/" element={<Landing />} />
      <Route path="/landing" element={<Landing />} />
      <Route path="/login" element={<Login />} />

      {/* ===== APP — NA SIDEBAR (Layout + Outlet) ===== */}
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/mtaa" element={<MtaaDashboard />} />
        <Route path="/churches" element={<Churches />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/search" element={<Search />} />

        {/* Entries */}
        <Route path="/entries" element={<SabbathEntries />} />
        <Route path="/entries/new" element={<EntryNew />} />
        <Route path="/entries/history" element={<EntryHistory />} />
        <Route path="/entries/:id" element={<EntryDetail />} />

        {/* SEC */}
        <Route path="/sec" element={<SecOverview />} />
        <Route path="/sec/submissions" element={<SecSubmissions />} />
        <Route path="/sec/special" element={<SecSpecialOfferings />} />

        {/* Church accounts */}
        <Route path="/church" element={<AccountsOverview />} />
        <Route path="/church/expenses" element={<Expenses />} />
        <Route path="/church/expenses/new" element={<ExpenseNew />} />
        <Route path="/church/bankcash" element={<BankCash />} />
        <Route path="/church/:id" element={<AccountDetail />} />
        <Route path="/departments" element={<DepartmentManagement />}
/>

        {/* Statements */}
        <Route path="/statement" element={<FinancialStatement />} />
        <Route path="/statement/compare" element={<Comparisons />} />
        <Route path="/statement/print" element={<PrintStatement />} />

        {/* Reports */}
        <Route path="/reports/sec" element={<SecMonthlyReport />} />
        <Route path="/reports/reminders" element={<Reminders />} />
        <Route path="/reports/archive" element={<ReportsArchive />} />
        <Route path="/reports/departments" element={<DepartmentReports />} />

        {/* Requisitions */}
        <Route path="/requisitions" element={<RequisitionList />} />
        <Route path="/requisitions/new" element={<RequisitionNew />} />
        <Route path="/requisitions/:id" element={<RequisitionDetail />} />
        <Route path="/requisitions/:id/attachments" element={<RequisitionAttachments />} />

        {/* Budget */}
        <Route path="/budget" element={<BudgetList />} />
        <Route path="/budget/new" element={<BudgetNew />} />
        <Route path="/budget/split" element={<BudgetMonthlySplit />} />
        <Route path="/budget/tracking" element={<BudgetTracking />} />
        <Route path="/budget/transfers" element={<BudgetTransfers />} />

        {/* Users & security */}
        <Route path="/users" element={<Users />} />
        <Route path="/users/permissions" element={<Permissions />} />
        <Route path="/security/audit" element={<AuditLog />} />
        <Route path="/security/backup" element={<Backup />} />

        {/* Settings & system */}
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/about" element={<About />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}