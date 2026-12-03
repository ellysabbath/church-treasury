import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import Layout from "./components/Layout";
import { currentUser, ensureUsers } from "./lib/auth";
import { autoBackupWeekly } from "./lib/backup";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";

import SabbathEntries from "./pages/entries/SabbathEntries";
import EntryNew from "./pages/entries/EntryNew";
import EntryDetail from "./pages/entries/EntryDetail";
import EntryHistory from "./pages/entries/EntryHistory";

import SecOverview from "./pages/sec/SecOverview";
import SecSubmissions from "./pages/sec/SecSubmissions";
import SecSpecialOfferings from "./pages/sec/SecSpecialOfferings";

import AccountsOverview from "./pages/church/AccountsOverview";
import AccountDetail from "./pages/church/AccountDetail";
import Expenses from "./pages/church/Expenses";
import ExpenseNew from "./pages/church/ExpenseNew";
import BankCash from "./pages/church/BankCash";

import FinancialStatement from "./statements/FinancialStatement";
import Comparisons from "./statements/Comparisons";
import PrintStatement from "./statements/PrintStatement";

import SecMonthlyReport from "./pages/reports/SecMonthlyReport";
import Reminders from "./pages/reports/Reminders";
import ReportsArchive from "./pages/reports/ReportsArchive";
import DepartmentReports from "./pages/reports/DepartmentReports";

import RequisitionList from "./pages/requisitions/RequisitionList";
import RequisitionNew from "./pages/requisitions/RequisitionNew";
import RequisitionDetail from "./pages/requisitions/RequisitionDetail";
import RequisitionAttachments from "./pages/requisitions/RequisitionAttachments";

import BudgetList from "./pages/budget/BudgetList";
import BudgetNew from "./pages/budget/BudgetNew";
import BudgetMonthlySplit from "./pages/budget/BudgetMonthlySplit";
import BudgetTracking from "./pages/budget/BudgetTracking";
import BudgetTransfers from "./pages/budget/BudgetTransfers";

import Users from "./pages/users/Users";
import Permissions from "./pages/users/Permissions";

import AuditLog from "./pages/security/AuditLog";
import Backup from "./pages/security/Backup";

import SettingsPage from "./pages/settings/Settings";
import About from "./pages/settings/About";
import Profile from "./pages/Profile";
import Search from "./pages/Search";
import Churches from "./pages/churches/Churches";
import MtaaDashboard from "./pages/mtaa/MtaaDashboard";

export default function App() {
  useEffect(() => {
    ensureUsers();
    autoBackupWeekly();
  }, []);

  const user = currentUser();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/*" element={
        user ? <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/search" element={<Search />} />
            <Route path="/churches" element={<Churches />} />
            <Route path="/mtaa" element={<MtaaDashboard />} />

            <Route path="/entries" element={<SabbathEntries />} />
            <Route path="/entries/new" element={<EntryNew />} />
            <Route path="/entries/:id" element={<EntryDetail />} />
            <Route path="/entries/history" element={<EntryHistory />} />

            <Route path="/sec" element={<SecOverview />} />
            <Route path="/sec/submissions" element={<SecSubmissions />} />
            <Route path="/sec/special" element={<SecSpecialOfferings />} />

            <Route path="/church" element={<AccountsOverview />} />
            <Route path="/church/:id" element={<AccountDetail />} />
            <Route path="/church/expenses" element={<Expenses />} />
            <Route path="/church/expenses/new" element={<ExpenseNew />} />
            <Route path="/church/bankcash" element={<BankCash />} />

            <Route path="/statement" element={<FinancialStatement />} />
            <Route path="/statement/compare" element={<Comparisons />} />
            <Route path="/statement/print" element={<PrintStatement />} />

            <Route path="/reports/sec" element={<SecMonthlyReport />} />
            <Route path="/reports/reminders" element={<Reminders />} />
            <Route path="/reports/archive" element={<ReportsArchive />} />
            <Route path="/reports/departments" element={<DepartmentReports />} />

            <Route path="/requisitions" element={<RequisitionList />} />
            <Route path="/requisitions/new" element={<RequisitionNew />} />
            <Route path="/requisitions/:id" element={<RequisitionDetail />} />
            <Route path="/requisitions/:id/attachments" element={<RequisitionAttachments />} />

            <Route path="/budget" element={<BudgetList />} />
            <Route path="/budget/new" element={<BudgetNew />} />
            <Route path="/budget/split" element={<BudgetMonthlySplit />} />
            <Route path="/budget/tracking" element={<BudgetTracking />} />
            <Route path="/budget/transfers" element={<BudgetTransfers />} />

            <Route path="/users" element={<Users />} />
            <Route path="/users/permissions" element={<Permissions />} />

            <Route path="/security/audit" element={<AuditLog />} />
            <Route path="/security/backup" element={<Backup />} />

            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/about" element={<About />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout> : <Navigate to="/login" replace />
      } />
    </Routes>
  );
}