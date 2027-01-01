import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, ProtectedRoute } from './features/auth/AuthContext'
import ForgotPasswordPage from './features/auth/ForgotPasswordPage'
import LoginPage from './features/auth/LoginPage'
import BusinessPage from './features/business/BusinessPage'
import CoveragePage from './features/coverage/CoveragePage'
import SellerAccess from './features/sellers/SellerAccess'
import RegistrationPage from './features/sellers/RegistrationPage'
import OnboardingPage from './features/sellers/OnboardingPage'

import DashboardPage from './features/dashboard/DashboardPage'
import BankDetailsPage from './features/catalog/BankDetailsPage'
import HistoryPage from './features/history/HistoryPage'
import OrdersPage from './features/orders/OrdersPage'
import PickupsPage from './features/pickups/PickupsPage'
import ProductsPage from './features/products/ProductsPage'
import SettingsPage from './features/settings/SettingsPage'
import SellerLayout from './layouts/SellerLayout'
import OfflineNotice from './components/OfflineNotice'
import { RealtimeProvider } from './services/realtime'
import { ThemeProvider } from './services/ThemeContext'
import './index.css'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ThemeProvider>
      <RealtimeProvider>
        <AuthProvider>
        <OfflineNotice />
        <Toaster position="top-right" toastOptions={{
          duration: 2800,
          style: {
            background: 'var(--bg-surface)',
            color: 'var(--text-ink)',
            border: '1px solid var(--border-line)',
          },
        }} />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/register" element={<RegistrationPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="onboarding" element={<OnboardingPage />} />
            <Route element={<SellerAccess />}>
              <Route element={<SellerLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="products" element={<ProductsPage />} />
                <Route path="inventory" element={<Navigate to="/products" replace />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="pickups" element={<PickupsPage />} />
                <Route path="coverage" element={<CoveragePage />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="business" element={<BusinessPage />} />
                <Route path="bank" element={<BankDetailsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </AuthProvider>
      </RealtimeProvider>
    </ThemeProvider>
  </BrowserRouter>,
)
