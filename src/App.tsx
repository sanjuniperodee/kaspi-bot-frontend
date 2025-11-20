import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import KaspiAccounts from './pages/KaspiAccounts';
import Products from './pages/Products';
import Jobs from './pages/Jobs';
import Settings from './pages/Settings';
import Admin from './pages/Admin';
import AdminStats from './pages/AdminStats';
import AdminPlans from './pages/AdminPlans';
import Orders from './pages/Orders';
import Shipments from './pages/Shipments';
import PriceHistory from './pages/PriceHistory';
import MonitoringDashboard from './pages/MonitoringDashboard';
import AutoPricingSettings from './pages/AutoPricingSettings';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute from './components/AdminRoute';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/accounts"
            element={
              <PrivateRoute>
                <KaspiAccounts />
              </PrivateRoute>
            }
          />
          <Route
            path="/products"
            element={
              <PrivateRoute>
                <Products />
              </PrivateRoute>
            }
          />
          <Route
            path="/jobs"
            element={
              <PrivateRoute>
                <Jobs />
              </PrivateRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <PrivateRoute>
                <Settings />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <PrivateRoute>
                <AdminRoute>
                  <Admin />
                </AdminRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/stats"
            element={
              <PrivateRoute>
                <AdminRoute>
                  <AdminStats />
                </AdminRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/plans"
            element={
              <PrivateRoute>
                <AdminRoute>
                  <AdminPlans />
                </AdminRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <PrivateRoute>
                <Orders />
              </PrivateRoute>
            }
          />
          <Route
            path="/shipments"
            element={
              <PrivateRoute>
                <Shipments />
              </PrivateRoute>
            }
          />
          <Route
            path="/price-history"
            element={
              <PrivateRoute>
                <PriceHistory />
              </PrivateRoute>
            }
          />
          <Route
            path="/monitoring"
            element={
              <PrivateRoute>
                <MonitoringDashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/auto-pricing"
            element={
              <PrivateRoute>
                <AutoPricingSettings />
              </PrivateRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

