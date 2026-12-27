
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../Dashboard/DashboardLayout';
import MemberProfile from './MemberProfile';
import ManagerProfile from './ManagerProfile';
import AdminProfile from './AdminProfile';

export const ProfilePage = () => {
  const { user } = useAuth();

  if (!user) {
    return <div>Loading...</div>;
  }

  const role = user.role?.toUpperCase();

  const renderProfile = () => {
    switch (role) {
      case 'STUDENT':
        return <MemberProfile userId={user.id} />;

      case 'TEACHER':
        return <ManagerProfile userId={user.id} />;

      case 'ADMIN':
        return <AdminProfile userId={user.id} />;

      default:
        return <div>Invalid user role.</div>;
    }
  };

  return (
    <DashboardLayout>
      {renderProfile()}
    </DashboardLayout>
  );
};
