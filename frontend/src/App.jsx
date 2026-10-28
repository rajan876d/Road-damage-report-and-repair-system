import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminManagement from "./pages/admin/AdminManagement";
import AdminUsers from "./pages/admin/AdminUsers";
import DashboardLayout from "./pages/user/Dashboard";
import DashboardHome from "./pages/user/DashboardHome";
import Login from "./pages/auth/Login";
import MyReports from "./pages/user/MyReports";
import Notifications from "./pages/user/Notifications";
import Profile from "./pages/user/Profile";
import Register from "./pages/auth/Register";
import Report from "./pages/user/Report";
import ThemeToggle from "./components/ThemeToggle";

export default function App() {
  return (
    <BrowserRouter>
      <ThemeToggle />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminManagement />} />
          <Route path="users" element={<AdminUsers />} />
        </Route>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate replace to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardHome />} />
          <Route path="/report" element={<Report />} />
          <Route path="/my-reports" element={<MyReports />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate replace to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}
