import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import AdminLayout from './layouts/AdminLayout.jsx'
import DashboardPage from './pages/admin/DashboardPage.jsx'
import AdminModulePage from './pages/admin/AdminModulePage.jsx'
import SettingsPage from './pages/admin/SettingsPage.jsx'
import StorefrontPage, { CartPage, CatalogPage, CheckoutPage, ConfirmationPage, HomePage, TrackingPage } from './pages/store/StorefrontPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/loja" element={<StorefrontPage />}>
        <Route index element={<HomePage />} />
        <Route path="produtos" element={<CatalogPage />} />
        <Route path="carrinho" element={<CartPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="encomenda/:code" element={<ConfirmationPage />} />
      </Route>
      <Route path="/acompanhar" element={<StorefrontPage />}>
        <Route index element={<TrackingPage />} />
      </Route>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="configuracoes" element={<SettingsPage />} />
        <Route path=":module" element={<AdminModulePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  )
}
