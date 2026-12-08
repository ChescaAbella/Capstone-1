
import { useState, useEffect } from 'react';
import DashboardLayout from './DashboardLayout';
import { Card, CardBody } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { Table } from '../../components/Table';
import { Modal } from '../../components/Modal';
import { Input, Select } from '../../components/Input';
import { useAuth } from '../../context/AuthContext';
import './Dashboard.css';

const AdminDashboard = () => {
  const { user, token } = useAuth();

  const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

  const isMockAdmin =
    import.meta.env.DEV && token?.startsWith('dev-');

  console.log('Is Mock Admin:', isMockAdmin);
  console.log('Admin ID:', user?.id);
  console.log('API BASE URL:', API_BASE_URL);

  const [showAddUser, setShowAddUser] = useState(false);
  const [users, setUsers] = useState([]);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'TEACHER',
  });

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [usersError, setUsersError] = useState('');

  // Load users.
  useEffect(() => {
    if (!user?.id) return;

    if (isMockAdmin) {
      setUsers([
        {
          id: 1,
          name: 'John Doe',
          email: 'john@example.com',
          role: 'STUDENT',
          status: 'active',
          joinDate: 'Demo data',
        },
        {
          id: 2,
          name: 'Jane Smith',
          email: 'jane@example.com',
          role: 'TEACHER',
          status: 'active',
          joinDate: 'Demo data',
        },
        {
          id: 3,
          name: 'Admin User',
          email: 'admin@example.com',
          role: 'ADMIN',
          status: 'active',
          joinDate: 'Demo data',
        },
        {
          id: 4,
          name: 'Bob Johnson',
          email: 'bob@example.com',
          role: 'STUDENT',
          status: 'inactive',
          joinDate: 'Demo data',
        },
      ]);
      return;
    }

    const fetchUsers = async () => {
      try {
        setUsersError('');

        const requestUrl = `${API_BASE_URL}/api/admin/users`;

        console.log('Loading users from:', requestUrl);

        const response = await fetch(requestUrl, {
          method: 'GET',
         headers: {
  'Authorization': `Bearer ${token}`,
  'X-User-Id': String(user.id),
},
        });

        console.log('Load Users Response URL:', response.url);
        console.log('Load Users HTTP Status:', response.status);

        const responseText = await response.text();

        console.log('Load Users Response Body:', responseText);

        const data = responseText ? JSON.parse(responseText) : [];

        if (!response.ok) {
          throw new Error(
            data.error || data.message || 'Unable to load users.'
          );
        }

        if (!Array.isArray(data)) {
          throw new Error('Unexpected response while loading users.');
        }

        setUsers(
          data.map((item) => ({
            id: item.id,
            name: item.name,
            email: item.email,
            role: item.role,
            status: item.active ? 'active' : 'inactive',
            joinDate: item.createdAt
              ? item.createdAt.substring(0, 10)
              : 'N/A',
          }))
        );
      } catch (error) {
        console.error('Load users error:', error);
        setUsersError(error.message);
      }
    };

    fetchUsers();
  }, [user?.id, isMockAdmin, API_BASE_URL]);

  const systemStats = [
    { id: 1, name: 'Total Users', value: '150', icon: '👥' },
    { id: 2, name: 'Active Sessions', value: '45', icon: '🔗' },
    { id: 3, name: 'Total Submissions', value: '2,450', icon: '📤' },
    { id: 4, name: 'System Uptime', value: '99.9%', icon: '⚡' },
  ];

  const activityLog = [
    {
      id: 1,
      action: 'User Registration',
      user: 'New User',
      timestamp: '5 mins ago',
      type: 'success',
    },
    {
      id: 2,
      action: 'Project Created',
      user: 'Project Manager',
      timestamp: '2 hours ago',
      type: 'success',
    },
    {
      id: 3,
      action: 'Submission Uploaded',
      user: 'John Doe',
      timestamp: '3 hours ago',
      type: 'success',
    },
    {
      id: 4,
      action: 'User Deactivated',
      user: 'Bob Johnson',
      timestamp: '1 day ago',
      type: 'warning',
    },
  ];

  // Create a Teacher account.
  const handleCreateUser = async (event) => {
    event.preventDefault();

    console.log('========== CREATE USER START ==========');
    console.log('CREATE USER FUNCTION CALLED');
    console.log('Is Mock Admin:', isMockAdmin);
    console.log('Admin ID:', user?.id);

    if (saving) return;

    setFormError('');
    setFormSuccess('');

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();

    if (!name || !email) {
      setFormError('Please enter the full name and email.');
      return;
    }

    if (!user?.id) {
      setFormError('Admin ID is missing. Please log in again.');
      return;
    }

    try {
      setSaving(true);

      if (isMockAdmin) {
        const newUser = {
          id: Date.now(),
          name,
          email,
          role: formData.role,
          status: 'active',
          joinDate: 'Demo data',
        };

        setUsers((previousUsers) => [
          ...previousUsers,
          newUser,
        ]);

        setFormSuccess(
          'Mock Teacher added for testing only. This account was NOT saved to Supabase.'
        );
      } else {
        const requestBody = {
          name,
          email,
          role: formData.role,
          passwordHash: null,
        };

        const requestUrl = `${API_BASE_URL}/api/admin/users`;

        console.log('Create User Request URL:', requestUrl);
        console.log('Create User Request Body:', requestBody);
        console.log('Create User Admin ID:', user.id);
        console.log('ABOUT TO SEND CREATE USER REQUEST');

        const response = await fetch(requestUrl, {
          method: 'POST',
          headers: {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`,
  'X-User-Id': String(user.id),
},
          body: JSON.stringify(requestBody),
        });

        console.log('========== CREATE USER RESPONSE ==========');
        console.log('Response URL:', response.url);
        console.log('HTTP STATUS:', response.status);
        console.log('Response OK:', response.ok);
        console.log('Response Type:', response.type);

        const responseText = await response.text();

        console.log('Raw Response Body:', responseText);

        let result;

        try {
          result = responseText ? JSON.parse(responseText) : {};
        } catch (parseError) {
          console.error('Response JSON parsing error:', parseError);
          throw new Error(
            'The server returned an invalid response. Check the Console.'
          );
        }

        console.log(
          'Complete Create User Response:',
          JSON.stringify(result, null, 2)
        );

        if (!response.ok) {
          throw new Error(
            result.error ||
              result.message ||
              `Failed to create user. HTTP ${response.status}`
          );
        }

        if (!result.id || !result.email) {
          throw new Error(
            'The response does not contain a valid saved user ID and email. The account was not added to the dashboard.'
          );
        }

        setUsers((previousUsers) => [
          ...previousUsers,
          {
            id: result.id,
            name: result.name,
            email: result.email,
            role: result.role,
            status: result.active ? 'active' : 'inactive',
            joinDate: result.createdAt
              ? result.createdAt.substring(0, 10)
              : 'N/A',
          },
        ]);

        setFormSuccess('Teacher account created successfully!');
      }

      setFormData({
        name: '',
        email: '',
        role: 'TEACHER',
      });

      setShowAddUser(false);

      console.log('CREATE USER PROCESS COMPLETED');
    } catch (error) {
      console.error('Create User error:', error);
      setFormError(error.message);
    } finally {
      setSaving(false);
      console.log('========== CREATE USER END ==========');
    }
  };

  const userColumns = [
    {
      key: 'name',
      label: 'Name',
      width: '20%',
    },
    {
      key: 'email',
      label: 'Email',
      width: '25%',
    },
    {
      key: 'role',
      label: 'Role',
      width: '15%',
      render: (role) => (
        <Badge
          variant={
            role === 'ADMIN'
              ? 'danger'
              : role === 'TEACHER'
                ? 'warning'
                : 'info'
          }
        >
          {role}
        </Badge>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      width: '15%',
      render: (status) => (
        <Badge
          variant={status === 'active' ? 'success' : 'default'}
        >
          {status}
        </Badge>
      ),
    },
    {
      key: 'joinDate',
      label: 'Join Date',
      width: '20%',
    },
  ];

  const activityColumns = [
    {
      key: 'action',
      label: 'Action',
      width: '25%',
    },
    {
      key: 'user',
      label: 'User',
      width: '25%',
    },
    {
      key: 'timestamp',
      label: 'Time',
      width: '25%',
    },
    {
      key: 'type',
      label: 'Type',
      width: '25%',
      render: (type) => (
        <Badge
          variant={
            type === 'success'
              ? 'success'
              : type === 'warning'
                ? 'warning'
                : 'info'
          }
        >
          {type}
        </Badge>
      ),
    },
  ];

  return (
    <DashboardLayout role="ADMIN">
      <div className="welcome-section">
        <h1>Welcome, {user?.name?.split(' ')[0]}! 👋</h1>
        <p>System overview and management tools</p>
      </div>

      {/* System Stats */}
      <div className="stats-grid">
        {systemStats.map((stat) => (
          <Card key={stat.id}>
            <CardBody className="stat-card">
              <div className="stat-icon">{stat.icon}</div>
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.name}</div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Action Bar */}
      <div className="action-bar">
        <Button
          variant="primary"
          type="button"
          onClick={() => {
            setFormError('');
            setFormSuccess('');
            setShowAddUser(true);
          }}
        >
          + Add User
        </Button>

        <Button variant="secondary" type="button">
          Generate Report
        </Button>
      </div>

      {formSuccess && (
        <p className="success-message">{formSuccess}</p>
      )}

      {usersError && (
        <p className="error-message">{usersError}</p>
      )}

      {/* Users Management */}
      <div className="dashboard-section">
        <h2>👥 User Management</h2>
        <Table columns={userColumns} data={users} />
      </div>

      {/* Activity Log */}
      <div className="dashboard-section">
        <h2>📋 Activity Log</h2>
        <Table columns={activityColumns} data={activityLog} />
      </div>

      {/* Add User Modal */}
      <Modal
        isOpen={showAddUser}
        title="Add New User"
        onClose={() => {
          if (!saving) {
            setShowAddUser(false);
          }
        }}
        size="md"
      >
        <form
          className="user-form"
          onSubmit={handleCreateUser}
        >
          <Input
            label="Full Name"
            placeholder="Teacher's full name"
            fullWidth
            value={formData.name}
            onChange={(event) =>
              setFormData((previous) => ({
                ...previous,
                name: event.target.value,
              }))
            }
          />

          <Input
            label="Google Email"
            type="email"
            placeholder="teacher@school.edu"
            fullWidth
            value={formData.email}
            onChange={(event) =>
              setFormData((previous) => ({
                ...previous,
                email: event.target.value,
              }))
            }
          />

          <Select
            label="Role"
            value={formData.role}
            options={[
              {
                value: 'TEACHER',
                label: 'Teacher',
              },
            ]}
            onChange={(event) =>
              setFormData((previous) => ({
                ...previous,
                role: event.target.value,
              }))
            }
            fullWidth
          />

          {formError && (
            <p className="error-message">{formError}</p>
          )}

          <div className="modal-actions">
            <Button
              variant="primary"
              fullWidth
              type="submit"
              disabled={saving}
            >
              {saving ? 'Creating...' : 'Create User'}
            </Button>

            <Button
              variant="ghost"
              fullWidth
              type="button"
              disabled={saving}
              onClick={() => setShowAddUser(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default AdminDashboard;
