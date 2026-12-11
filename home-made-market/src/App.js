import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Home from "./Home";
import StorePage from "./pages/StorePage";
import SellerLogin from "./pages/SellerLogin";
import SellerDashboard from "./pages/SellerDashboard";
import EditProfile from "./pages/EditProfile";
import CategoryPage from "./pages/CategoryPage";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ProtectedRoute from "./components/ProtectedRoute";

/* The Redux Provider lives in index.js */
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/store/:id" element={<StorePage />} />
        <Route path="/category/:name" element={<CategoryPage />} />
        <Route path="/seller/login" element={<SellerLogin />} />
        <Route path="/seller/forgot-password" element={<ForgotPassword />} />
        <Route path="/seller/reset-password/:token" element={<ResetPassword />} />
        <Route
          path="/seller/dashboard"
          element={
            <ProtectedRoute>
              <SellerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/profile"
          element={
            <ProtectedRoute>
              <EditProfile />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
