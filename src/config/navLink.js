import { Home, Library, BookMarked, User, BookOpen, Users, CreditCard, ClipboardList, Settings } from "lucide-react";

export const memberLinks = [
  { label: "Dashboard", to: "/member", Icon: Home, end: true },
  { label: "Browse Books", to: "/member/books", Icon: Library },
  { label: "My Borrowed Books", to: "/member/loans", Icon: BookMarked },
  { label: "My Fines", to: "/member/fines", Icon: CreditCard },
  { label: "My Profile", to: "/member/profile", Icon: User },
];

export const adminLinks = [
  { label: "Dashboard", to: "/admin", Icon: Home, end: true },
  { label: "Manage Books", to: "/admin/books", Icon: BookOpen },
  { label: "Manage Members", to: "/admin/members", Icon: Users },
  { label: "Borrow Requests", to: "/admin/loans", Icon: ClipboardList },
  { label: "Reports & Settings", to: "/admin/settings", Icon: Settings },
  { label: "My Profile", to: "/admin/profile", Icon: User },
];