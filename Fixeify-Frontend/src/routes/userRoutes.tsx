import { lazy } from "react";
import { Route } from "react-router-dom";
import Home from "../pages/User/Home";
import PublicRoute from "../components/ProtectedRoutes/PublicRoute";
import UserPrivateRoute from "../components/ProtectedRoutes/UserPrivateRoute";
import HomeRoute from "../components/ProtectedRoutes/HomeRoute";

const Login = lazy(() => import("../pages/User/Login"));
const Register = lazy(() => import("../pages/User/Register"));
const Profile = lazy(() => import("../pages/User/Profile"));
const FixeifyProForm = lazy(() => import("../pages/User/FixeifyProForm"));
const SuccessPage = lazy(() => import("../components/User/SuccessPage"));
const UserLocation = lazy(() => import("../pages/User/UserLocation"));
const NearbyPros = lazy(() => import("../pages/User/NearbyPros"));
const ProDetails = lazy(() => import("../pages/User/ProDetails"));
const ResetPassword = lazy(() => import("../pages/User/ResetPassword"));
const BookingForm = lazy(() => import("../pages/User/BookingForm"));
const PaymentSuccess = lazy(() => import("../components/User/PaymentSuccess"));
const ChatPage = lazy(() => import("@/pages/User/ChatPage"));

const userRoutes = (
  <>
    <Route element={<PublicRoute />}>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/reset-password" element={<ResetPassword />} />
    </Route>
    <Route element={<HomeRoute />}>
      <Route path="/" element={<Home />} />
      <Route path="/home" element={<Home />} />
    </Route>
    <Route path="/become-pro" element={<FixeifyProForm />} />
    <Route path="/success" element={<SuccessPage />} />
    <Route element={<UserPrivateRoute />}>
    
      <Route path="/profile" element={<Profile />} />
      <Route path="/location" element={<UserLocation />} />
      <Route path="/nearby-pros" element={<NearbyPros />} />
      <Route path="/pro-details/:proId" element={<ProDetails />} />
      <Route path="/book/:proId" element={<BookingForm />} />
      <Route path="/payment-success" element={<PaymentSuccess/>} />
      <Route path="/chat/:proId" element={<ChatPage/>} />
    </Route>
  </>
);

export default userRoutes;