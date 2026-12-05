import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { AdminUser } from './types';
import { StorefrontPage } from './pages/StorefrontPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export default function App() {
  const [currentAdmin, setCurrentAdmin] = useState<AdminUser | null>(null);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StorefrontPage />} />
        <Route path="/checkout" element={<StorefrontPage scrollToCheckoutOnMount />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route
          path="/admin/login"
          element={
            <AdminLoginPage
              currentAdmin={currentAdmin}
              onLoginSuccess={(admin) => setCurrentAdmin(admin)}
            />
          }
        />
        <Route
          path="/admin"
          element={
            <AdminDashboardPage
              currentAdmin={currentAdmin}
              onAdminUpdated={(admin) => setCurrentAdmin(admin)}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
