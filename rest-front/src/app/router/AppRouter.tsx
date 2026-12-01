import { Route, Routes } from 'react-router-dom';

import { MainLayout } from '@/components/layout/MainLayout';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';

import { HomePage } from '@/pages/HomePage/HomePage';
import { LoginPage } from '@/pages/LoginPage/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage/RegisterPage';
import { ListingPage } from '@/pages/ListingPage/ListingPage';
import { NotFoundPage } from '@/pages/NotFoundPage/NotFoundPage';
import { AccountPage } from '@/pages/AccountPage/AccountPage';
import { PropertyManagementPage } from '@/pages/PropertyManagementPage/PropertyManagementPage';
import { ReceivedBookingsPage } from '@/pages/ReceivedBookingsPage/ReceivedBookingsPage';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />

        <Route path="/login" element={<LoginPage />} />

        <Route path="/register" element={<RegisterPage />} />

        <Route path="/properties/:id" element={<ListingPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/account" element={<AccountPage />} />

          <Route path="/my-properties" element={<PropertyManagementPage />} />

          <Route path="/received-bookings" element={<ReceivedBookingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
