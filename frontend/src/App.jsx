import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation
} from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerificationPage } from './pages/VerificationPage';
import { ProfilePage } from './pages/Profile/ProfilePage';
import TeacherLogin from './pages/TeacherLogin';//update

import StudentDashboard from './pages/Dashboard/StudentDashboard';
import TeacherDashboard from './pages/Dashboard/TeacherDashboard';
import AdminDashboard from './pages/Dashboard/AdminDashboard';

import StudentDeliverablesPage from './pages/Student/Deliverables';
import DeliverableSubmitPage from './pages/Student/DeliverableSubmit';
import HistoryPage from './pages/Student/History';
import AssignmentsPage from './pages/Student/Assignments';

import MockUserPanel from './components/MockUserPanel';
import TeacherDeliverables from './pages/Teacher/TeacherDeliverables';
import ClassMembers from './pages/Teacher/ClassMembers';
import Analytics from './pages/Teacher/Analytics';
import Settings from './pages/Teacher/Settings';

import AdminLoginPage from './pages/AdminLoginPage';

import './styles/global.css';

// Protected Route Component
const ProtectedRoute = ({
  children,
  requiredRole,
  loginPath = '/login'
}) => {
  const { isAuthenticated, user, loading } = useAuth();

  const location = useLocation();
  
  console.log('Assignment route check:', {
    isAuthenticated,
    userRole: user?.role,
    requiredRole
});

  // Wait for AuthContext to restore the saved session
  if (loading) {
    return <div>Restoring your session...</div>;
  }

  // Redirect only when there is no valid saved session
  if (!isAuthenticated || !user) {
    return (
  <Navigate
    to={loginPath}
    state={{ from: location }}
    replace
  />
   );
  }

  // Check the account role
  if (
    requiredRole &&
    user?.role?.toUpperCase() !== requiredRole.toUpperCase()
  ) {
    return <Navigate to="/" replace />;
  }

  return children;
};


// Dashboard Router
function DashboardRouter() {
  const { user } = useAuth();

  const role = user?.role?.toUpperCase();

  if (role === 'STUDENT') {
    return <StudentDashboard />;
  }

  if (role === 'TEACHER') {
    return <TeacherDashboard />;
  }

  if (role === 'ADMIN') {
    return <AdminDashboard />;
  }

  return <Navigate to="/" replace />;
}

// Application Routes
function AppContent() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />{/*update*/}
      <Route path="/teacher/login" element={<TeacherLogin />} />{/*update*/}
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify" element={<VerificationPage />} />

      {/* Profile */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Actual Admin Login Dashboard */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute
            requiredRole="ADMIN"
            loginPath="/admin/login"
          >
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Role-Based Dashboard - Used by Mock User */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardRouter />
          </ProtectedRoute>
        }
      />

      {/* Student Routes */}
      <Route
        path="/student/assignments"
        element={
          <ProtectedRoute requiredRole="STUDENT">
            <AssignmentsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/deliverables"
        element={
          <ProtectedRoute requiredRole="STUDENT">
            <StudentDeliverablesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/deliverables/:id"
        element={
          <ProtectedRoute requiredRole="STUDENT">
            <DeliverableSubmitPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/history"
        element={
          <ProtectedRoute requiredRole="STUDENT">
            <HistoryPage />
          </ProtectedRoute>
        }
      />

      {/* Teacher Routes */}
      <Route
        path="/deliverables"
        element={
          <ProtectedRoute requiredRole="TEACHER">
            <TeacherDeliverables />
          </ProtectedRoute>
        }
      />

      <Route
        path="/team"
        element={
          <ProtectedRoute requiredRole="TEACHER">
            <ClassMembers />
          </ProtectedRoute>
        }
      />

      <Route
        path="/analytics"
        element={
          <ProtectedRoute requiredRole="TEACHER">
            <Analytics />
          </ProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <ProtectedRoute requiredRole="TEACHER">
            <Settings />
          </ProtectedRoute>
        }
      />

      {/* Unknown Routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// Main App
function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
        <MockUserPanel />
      </AuthProvider>
    </Router>
  );
}

export default App;
