import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminManagement from "./pages/admin/AdminManagement";
import AdminCompleted from "./pages/admin/AdminCompleted";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminPendingRequests from "./pages/admin/AdminPendingRequests";
import DashboardLayout from "./pages/user/Dashboard";
import Login from "./pages/auth/Login";
import MyReports from "./pages/user/MyReports";
import MyRequests from "./pages/user/MyRequests";
import Notifications from "./pages/user/Notifications";
import Profile from "./pages/user/Profile";
import Register from "./pages/auth/Register";
import Report from "./pages/user/Report";
import CompletedFacilities from "./pages/CompletedFacilities";
import Landing from "./pages/Landing";
import NotFound from "./pages/NotFound";
import { ThemeInitializer } from "./components/ThemeToggle";

export default function App() {
  return (
    <BrowserRouter>
      <ThemeInitializer />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<Landing />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminManagement />} />
          <Route path="completed" element={<AdminCompleted />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="requests" element={<AdminPendingRequests />} />
          <Route path="approved-requests" element={<Navigate replace to="/admin/requests" />} /></Route>
        <Route path="/completed-facilities" element={<CompletedFacilities />} />
        <Route element={<DashboardLayout />}>
          <Route path="/report" element={<Report />} />
          <Route path="/my-reports" element={<MyReports />} />
          <Route path="/my-requests" element={<MyRequests />} />
          <Route path="/my-completed-facilities" element={<CompletedFacilities />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
