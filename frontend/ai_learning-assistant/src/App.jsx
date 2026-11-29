import React, { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import { useAuth } from "./context/AuthContext";
import AppLayout from "./layouts/AppLayout";
import ProtectedRoute, { AdminRoute } from "./components/auth/ProtectedRoute";
import Spinner from "./components/common/Spinner";

const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage"));
const DocumentListPage = lazy(() => import("./pages/documents/DocumentListPage"));
const DocumentDetailPage = lazy(() => import("./pages/documents/DocumentDetailPage"));
const FlashcardsListPage = lazy(() => import("./pages/flashcards/FlashcardsListPage"));
const FlashcardPage = lazy(() => import("./pages/flashcards/FlashcardPage"));
const FavoritesPage = lazy(() => import("./pages/flashcards/FavoritesPage"));
const QuizzesListPage = lazy(() => import("./pages/quizzes/QuizzesListPage"));
const QuizTakePage = lazy(() => import("./pages/quizzes/QuizTakePage"));
const QuizResultPage = lazy(() => import("./pages/quizzes/QuizResultPage"));
const ProfilePage = lazy(() => import("./pages/profile/ProfilePage"));
const AnalyticsPage = lazy(() => import("./pages/analytics/AnalyticsPage"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage"));
const AdminDocumentsPage = lazy(() => import("./pages/admin/AdminDocumentsPage"));

const LoginPage = lazy(() => import("./pages/Auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/Auth/RegisterPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const IntroPage = lazy(() => import("./pages/intro/IntroPage"));

const App = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <Spinner label="Loading your workspace…" />
      </div>
    );
  }

  return (
    <Router>
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-paper"><Spinner /></div>}>
      <Routes>
        <Route path="/" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <IntroPage />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
        <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />

        {/* Authenticated area */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            <Route path="/documents" element={<DocumentListPage />} />
            <Route path="/documents/:id" element={<DocumentDetailPage />} />
            <Route path="/documents/:id/flashcards" element={<FlashcardPage />} />

            <Route path="/flashcards" element={<FlashcardsListPage />} />
            <Route path="/flashcards/:setId" element={<FlashcardPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />

            <Route path="/quizzes" element={<QuizzesListPage />} />
            <Route path="/quizzes/:quizId" element={<QuizTakePage />} />
            <Route path="/quizzes/:quizId/results" element={<QuizResultPage />} />

            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            {/* Administration */}
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/documents" element={<AdminDocumentsPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </Router>
  );
};

export default App;
