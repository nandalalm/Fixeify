import { lazy } from "react";
import { Route } from "react-router-dom";
import ProPrivateRoute from "../components/ProtectedRoutes/ProPrivateRoute";

const ProDashboard = lazy(() => import("../pages/Pro/ProDashboard"));
const ProProfile = lazy(() => import("../pages/Pro/ProProfile"));
const ProSlotManagement = lazy(() => import("../pages/Pro/ProSlotManagement"));
const JobManagementPage = lazy(() => import("@/pages/Pro/JobManagementPage"));
const ProWalletManagement = lazy(() => import("@/pages/Pro/ProWalletManagement"));
const ProMessages = lazy(() => import("@/pages/Pro/ProMessages"));
const ProRatingReview = lazy(() => import("@/pages/Pro/ProRatingReview"));
const ProConflicts = lazy(() => import("@/pages/Pro/ProConflicts"));
const ProEarnings = lazy(() => import("@/pages/Pro/ProEarnings"));

const proRoutes = (
  <>
    <Route element={<ProPrivateRoute />}>
      <Route path="/pro-dashboard" element={<ProDashboard />} />
      <Route path="/pro/profile" element={<ProProfile />} />
      <Route path="/pro/jobs" element={<JobManagementPage/>} />
      <Route path="/pro/earnings" element={<ProEarnings />} />
      <Route path="/pro/messages" element={<ProMessages/>} />
      <Route path="/pro/ratings" element={<ProRatingReview />} />
      <Route path="/pro/slot-management" element={<ProSlotManagement />} />
      <Route path="/pro/wallet/:proId" element={<ProWalletManagement/>} />
      <Route path="/pro/conflicts" element={<ProConflicts />} />
    </Route>
  </>
);

export default proRoutes;