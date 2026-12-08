
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthLayout, Container } from '../components/Layout';
import { Alert } from '../components/Alert';
import './Auth.css';

const AdminLoginPage = () => {
  const navigate = useNavigate();
  const { loginWithEmailPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await loginWithEmailPassword(email, password);

      if (result.user.role !== 'ADMIN') {
        throw new Error('This login is for administrators only.');
      }

      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Admin login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <Container>
        <div className="auth-card">
          <div className="auth-header">
            <h1>📦 DeliverEase</h1>
            <p>Administrator Portal</p>
            <p>Sign in using your administrator credentials.</p>
          </div>

          {error && (
            <Alert
              type="danger"
              title="Login Failed"
              message={error}
              onClose={() => setError('')}
            />
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="admin-email">Email Address</label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter admin email"
              required
            />

            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Admin Login'}
            </button>
          </form>
        </div>
      </Container>
    </AuthLayout>
  );
};

export default AdminLoginPage;
