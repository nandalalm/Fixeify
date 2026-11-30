import { lazy } from "react";
import { Route } from "react-router-dom";
import PublicRoute from "../components/ProtectedRoutes/PublicRoute";
import AdminPrivateRoute from "../components/ProtectedRoutes/AdminPrivateRoute";

const AdminLogin = lazy(() => import("../pages/Admin/AdminLogin"));
const AdminDashboard = lazy(() => import("../pages/Admin/AdminDashboard"));
const UserManagement = lazy(() => import("../pages/Admin/AdminUserManagement"));
const AdminProManagement = lazy(() => import("../pages/Admin/AdminProManagement"));
const AdminCategoryManagement = lazy(() => import("../pages/Admin/AdminCategoryManagement"));
const ProProfileView = lazy(() => import("../components/Admin/ProProfileView"));
const AdminBookingManagement = lazy(() => import("@/pages/Admin/AdminBookingManagement"));
const AdminRevenueManagement = lazy(() => import("@/pages/Admin/AdminRevenueManagement"));
const AdminReviewManagement = lazy(() => import("@/pages/Admin/AdminReviewManagement"));
const AdminConflictManagement = lazy(() => import("@/pages/Admin/AdminConflictManagement"));

const adminRoutes = (
  <>
    <Route element={<PublicRoute />}>
      <Route path="/admin-login" element={<AdminLogin />} />
    </Route>
    <Route element={<AdminPrivateRoute />}>
      <Route path="/admin-dashboard" element={<AdminDashboard />} />
      <Route path="/admin/users" element={<UserManagement />} />
      <Route path="/admin/pro-management" element={<AdminProManagement />} />
      <Route path="/admin/categories" element={<AdminCategoryManagement />} />
      <Route path="/pro-profile/:id" element={<ProProfileView />} />
      <Route path="/admin/bookings" element={<AdminBookingManagement/>} />
      <Route path="/admin/revenue" element={<AdminRevenueManagement/>} />
      <Route path="/admin/reviews" element={<AdminReviewManagement />} />
      <Route path="/admin/conflits" element={<AdminConflictManagement />} />
    </Route>
  </>
);

export default adminRoutes;