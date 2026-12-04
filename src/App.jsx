
import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";

import DashboardLayout from "./components/layout/DashboardLayout";
import ProtectedRoute from "./components/common/ProtectedRoute";
import PageSkeleton from "./components/common/PageSkeleton";
import { memberLinks, adminLinks } from "./config/navLink";

// Public pages
const LandingPage = lazy(() => import("./pages/LandingPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const BrowseBooks = lazy(() => import("./pages/BrowseBooks"));

// Member pages
const MemberDashboard = lazy(() => import("./pages/member/MemberDashboard"));
const MemberBooks = lazy(() => import("./pages/member/MemberBooks"));
const MemberLoans = lazy(() => import("./pages/member/MemberLoans"));
const MemberFines = lazy(() => import("./pages/member/MemberFines"));
const MemberProfile = lazy(() => import("./pages/member/MemberProfile"));
const BookDetails = lazy(() => import("./pages/member/BookDetails"));

// Admin pages
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminBooks = lazy(() => import("./pages/admin/AdminBooks"));
const AdminMembers = lazy(() => import("./pages/admin/AdminMembers"));
const AdminLoans = lazy(() => import("./pages/admin/AdminLoans"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminProfile = lazy(() => import("./pages/admin/AdminProfile"));

export default function App() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/books" element={<BrowseBooks />} />
        <Route path="/contact" element={<ContactPage />} />

        <Route element={<ProtectedRoute role="member" />}>
          <Route path="/member" element={<DashboardLayout links={memberLinks} />}>
            <Route index element={<MemberDashboard />} />
            <Route path="books" element={<MemberBooks />} />
            <Route path="loans" element={<MemberLoans />} />
            <Route path="fines" element={<MemberFines />} />
            <Route path="profile" element={<MemberProfile />} />
            <Route path="books/:id" element={<BookDetails />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="/admin" element={<DashboardLayout links={adminLinks} />}>
            <Route index element={<AdminDashboard />} />
            <Route path="books" element={<AdminBooks />} />
            <Route path="members" element={<AdminMembers />} />
            <Route path="loans" element={<AdminLoans />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="profile" element={<AdminProfile />} />
          </Route>
        </Route>

        <Route
          path="/unauthorized"
          element={<h1 className="p-10 text-2xl">Unauthorized</h1>}
        />

        <Route
          path="*"
          element={<h1 className="p-10 text-2xl">Page not found</h1>}
        />
      </Routes>
    </Suspense>
  );
}
