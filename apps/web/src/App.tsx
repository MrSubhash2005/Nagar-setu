import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './i18n';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AboutHowPage } from './pages/AboutHowPage';
import { ServicesPage } from './pages/ServicesPage';
import { DistrictsPage } from './pages/DistrictsPage';
import { KnowYourCityPage } from './pages/KnowYourCityPage';
import { TrackPage } from './pages/TrackPage';
import { ContactPage, PrivacyPolicyPage, TermsOfUsePage } from './pages/StaticLegalPages';
import {
  AuthorityAcceptInvitePage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/AuthPages';
import { AuthorityActivatePage, AuthorityRequestAccessPage } from './pages/AuthorityAuthPages';
import { CitizenDashboard } from './dashboards/citizen/CitizenDashboard';
import { AuthorityDashboard } from './dashboards/authority/AuthorityDashboard';
import { AdminDashboard } from './dashboards/admin/AdminDashboard';

const queryClient = new QueryClient();

const ProtectedRoute: React.FC<{
  allowedRoles: Array<'CITIZEN' | 'AUTHORITY' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN'>;
  loginPath?: string;
  children: React.ReactElement;
}> = ({ allowedRoles, loginPath = '/login', children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="p-16 text-center text-sm opacity-70">Verifying secure session...</div>;
  }
  if (!user) {
    return <Navigate to={loginPath} replace />;
  }
  if (!allowedRoles.includes(user.primaryRole)) {
    return <Navigate to="/" replace />;
  }
  return children;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <div className="min-h-screen flex flex-col">
                <Navbar />
                <div className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/about" element={<AboutHowPage mode="about" />} />
                    <Route path="/how-it-works" element={<AboutHowPage mode="how" />} />
                    <Route path="/services" element={<ServicesPage />} />
                    <Route path="/districts" element={<DistrictsPage />} />
                    <Route path="/districts/:slug" element={<DistrictsPage />} />
                    <Route path="/know-your-city" element={<KnowYourCityPage />} />
                    <Route path="/track" element={<TrackPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy" element={<PrivacyPolicyPage />} />
                    <Route path="/terms" element={<TermsOfUsePage />} />

                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                    <Route path="/authority/login" element={<LoginPage authorityMode />} />
                    <Route path="/authority/accept-invite" element={<AuthorityAcceptInvitePage />} />
                    <Route path="/authority/request-access" element={<AuthorityRequestAccessPage />} />
                    <Route path="/authority/activate" element={<AuthorityActivatePage />} />
                    <Route path="/admin/login" element={<LoginPage adminMode />} />

                    <Route
                      path="/citizen/*"
                      element={
                        <ProtectedRoute allowedRoles={['CITIZEN', 'SUPER_ADMIN']}>
                          <CitizenDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/authority/*"
                      element={
                        <ProtectedRoute allowedRoles={['AUTHORITY']} loginPath="/authority/login">
                          <AuthorityDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/*"
                      element={
                        <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'DISTRICT_ADMIN']} loginPath="/admin/login">
                          <AdminDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </div>
                <Footer />
              </div>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
