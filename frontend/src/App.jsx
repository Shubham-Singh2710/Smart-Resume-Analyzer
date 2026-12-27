import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import NotificationsPage from './pages/shared/NotificationsPage';

import CandidateDashboard from './pages/candidate/CandidateDashboard';
import CandidateResumesPage from './pages/candidate/CandidateResumesPage';
import CandidateJobsPage from './pages/candidate/CandidateJobsPage';
import CandidateJobDetailPage from './pages/candidate/CandidateJobDetailPage';
import CandidateApplicationsPage from './pages/candidate/CandidateApplicationsPage';
import CandidateSavedJobsPage from './pages/candidate/CandidateSavedJobsPage';
import CandidateProfilePage from './pages/candidate/CandidateProfilePage';

import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';
import RecruiterJobsPage from './pages/recruiter/RecruiterJobsPage';
import RecruiterJobFormPage from './pages/recruiter/RecruiterJobFormPage';
import RecruiterApplicantsPage from './pages/recruiter/RecruiterApplicantsPage';
import RecruiterProfilePage from './pages/recruiter/RecruiterProfilePage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminActivityPage from './pages/admin/AdminActivityPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route
                path="/candidate"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<CandidateDashboard />} />
                <Route path="resumes" element={<CandidateResumesPage />} />
                <Route path="jobs" element={<CandidateJobsPage />} />
                <Route path="jobs/:id" element={<CandidateJobDetailPage />} />
                <Route path="applications" element={<CandidateApplicationsPage />} />
                <Route path="saved-jobs" element={<CandidateSavedJobsPage />} />
                <Route path="profile" element={<CandidateProfilePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>

              <Route
                path="/recruiter"
                element={
                  <ProtectedRoute allowedRoles={['recruiter']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<RecruiterDashboard />} />
                <Route path="jobs" element={<RecruiterJobsPage />} />
                <Route path="jobs/new" element={<RecruiterJobFormPage />} />
                <Route path="jobs/:id/edit" element={<RecruiterJobFormPage />} />
                <Route path="jobs/:jobId/applicants" element={<RecruiterApplicantsPage />} />
                <Route path="profile" element={<RecruiterProfilePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="jobs" element={<AdminJobsPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="activity" element={<AdminActivityPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
