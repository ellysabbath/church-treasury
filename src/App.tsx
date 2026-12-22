// ============================================================
// src/App.tsx
// ============================================================
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import type { ReactNode } from "react";

// ===== LAYOUT =====
import Layout from "./components/Layout";

// ===== AUTH =====
import { useAuth } from "./lib/AuthContext";
import type { Role } from "./lib/AuthContext";

// ===== LIB INIT =====
import { ensureChurches } from "./lib/churches";
import { autoBackupWeekly } from "./lib/backup";

// ===== PUBLIC =====
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyPhone from "./pages/VerifyPhone";
import ForgotPassword from "./pages/ForgotPassword";
import NewPassword from "./pages/NewPassword";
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
import DepartmentManagement from "./pages/churches/DepartmentManagement";

// ===== ENTRIES =====
import SabbathEntries from "./pages/entries/SabbathEntries";
import EntryNew from "./pages/entries/EntryNew";
import EntryDetail from "./pages/entries/EntryDetail";
import EntryHistory from "./pages/entries/EntryHistory";
import EntryReport from "./pages/entries/EntryReport";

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

// ===== STATEMENTS =====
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

// ============================================================
// ROLE CONSTANTS
// ============================================================
const ALL_ROLES: Role[] = [
  "MCHUNGAJI",
  "MZEE_KIONGOZI",
  "MHAZINI",
  "MKUU_WA_UWAKILI",
];

const PASTOR: Role[] = ["MCHUNGAJI"];
const PASTOR_ELDER_TREASURER: Role[] = [
  "MCHUNGAJI",
  "MZEE_KIONGOZI",
  "MHAZINI",
];
const PASTOR_LEGAL: Role[] = ["MCHUNGAJI", "MKUU_WA_UWAKILI"];

// ============================================================
// PROTECTED ROUTE
// ============================================================
function ProtectedRoute({
  roles,
  children,
}: {
  roles?: Role[];
  children: ReactNode;
}) {
  const { loading, isAuthenticated, hasRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        Inapakia...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && roles.length > 0 && !hasRole(roles)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// ============================================================
// APP
// ============================================================
export default function App() {
  useEffect(() => {
    try {
      ensureChurches();
      autoBackupWeekly();
    } catch (error: unknown) {
      console.warn("Init warning:", error);
    }
  }, []);

  return (
    <Routes>
      {/* PUBLIC PAGES */}
      <Route path="/" element={<Landing />} />
      <Route path="/landing" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-phone" element={<VerifyPhone />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/new-password" element={<NewPassword />} />

      {/* APP PAGES with Layout + auth + role protection */}
      <Route element={<Layout />}>
        {/* OVERVIEW */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mtaa"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <MtaaDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/churches"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <Churches />
            </ProtectedRoute>
          }
        />
        <Route
          path="/departments"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <DepartmentManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/search"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <Search />
            </ProtectedRoute>
          }
        />

        {/* ENTRIES */}
        <Route
          path="/entries"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <SabbathEntries />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entries/new"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <EntryNew />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entries/history"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <EntryHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entries/:id"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <EntryDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entries/:id/report"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <EntryReport />
            </ProtectedRoute>
          }
        />

        {/* SEC */}
        <Route
          path="/sec"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <SecOverview />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sec/submissions"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <SecSubmissions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sec/special"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <SecSpecialOfferings />
            </ProtectedRoute>
          }
        />

        {/* CHURCH ACCOUNTS */}
        <Route
          path="/church"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <AccountsOverview />
            </ProtectedRoute>
          }
        />
        <Route
          path="/church/expenses"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <Expenses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/church/expenses/new"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <ExpenseNew />
            </ProtectedRoute>
          }
        />
        <Route
          path="/church/bankcash"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <BankCash />
            </ProtectedRoute>
          }
        />
        <Route
          path="/church/:id"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <AccountDetail />
            </ProtectedRoute>
          }
        />

        {/* STATEMENTS */}
        <Route
          path="/statement"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <FinancialStatement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/statement/compare"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <Comparisons />
            </ProtectedRoute>
          }
        />
        <Route
          path="/statement/print"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <PrintStatement />
            </ProtectedRoute>
          }
        />

        {/* REPORTS */}
        <Route
          path="/reports/sec"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <SecMonthlyReport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/reminders"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <Reminders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/archive"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <ReportsArchive />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/departments"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <DepartmentReports />
            </ProtectedRoute>
          }
        />

        {/* REQUISITIONS */}
        <Route
          path="/requisitions"
          element={
            <ProtectedRoute roles={PASTOR_ELDER_TREASURER}>
              <RequisitionList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/requisitions/new"
          element={
            <ProtectedRoute roles={PASTOR_ELDER_TREASURER}>
              <RequisitionNew />
            </ProtectedRoute>
          }
        />
        <Route
          path="/requisitions/:id"
          element={
            <ProtectedRoute roles={PASTOR_ELDER_TREASURER}>
              <RequisitionDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/requisitions/:id/attachments"
          element={
            <ProtectedRoute roles={PASTOR_ELDER_TREASURER}>
              <RequisitionAttachments />
            </ProtectedRoute>
          }
        />

        {/* BUDGET */}
        <Route
          path="/budget"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <BudgetList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/budget/new"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <BudgetNew />
            </ProtectedRoute>
          }
        />
        <Route
          path="/budget/split"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <BudgetMonthlySplit />
            </ProtectedRoute>
          }
        />
        <Route
          path="/budget/tracking"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <BudgetTracking />
            </ProtectedRoute>
          }
        />
        <Route
          path="/budget/transfers"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <BudgetTransfers />
            </ProtectedRoute>
          }
        />

        {/* USERS & SECURITY */}
        <Route
          path="/users"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <Users />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users/permissions"
          element={
            <ProtectedRoute roles={PASTOR_LEGAL}>
              <Permissions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/security/audit"
          element={
            <ProtectedRoute roles={PASTOR_LEGAL}>
              <AuditLog />
            </ProtectedRoute>
          }
        />
        <Route
          path="/security/backup"
          element={
            <ProtectedRoute roles={PASTOR_LEGAL}>
              <Backup />
            </ProtectedRoute>
          }
        />

        {/* SETTINGS & SYSTEM */}
        <Route
          path="/settings"
          element={
            <ProtectedRoute roles={PASTOR}>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/about"
          element={
            <ProtectedRoute roles={ALL_ROLES}>
              <About />
            </ProtectedRoute>
          }
        />

        {/* 404 inside Layout */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}