import { Routes, Route } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import DashboardLayout from "./components/layout/DashboardLayout";
import ProtectedRoute from "./components/common/ProtectedRoute";
import MemberDashboard from "./pages/member/MemberDashboard";
import MemberBooks from "./pages/member/MemberBooks";
import MemberLoans from "./pages/member/MemberLoans";
import MemberFines from "./pages/member/MemberFines";
import MemberProfile from "./pages/member/MemberProfile";
import { memberLinks, adminLinks } from "./config/navLink";
import BookDetails from "./pages/member/BookDetails";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminBooks from "./pages/admin/AdminBooks";
import AdminMembers from "./pages/admin/AdminMembers";
import AdminLoans from "./pages/admin/AdminLoans";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminProfile from "./pages/admin/AdminProfile";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import BrowseBooks from "./pages/BrowseBooks";


export default function App() {
  return (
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

      <Route path="/unauthorized" element={<h1 className="p-10 text-2xl">Unauthorized</h1>} />
      <Route path="*" element={<h1 className="p-10 text-2xl">Page not found</h1>} />
    </Routes>
  );
}