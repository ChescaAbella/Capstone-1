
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
      <div className="login-page-wrapper">
        <div className="auth-container">
          <div className="auth-card admin-login-card">

            <div className="auth-header">
              <h1>📦 DeliverEase</h1>
              <p>Administrator Login</p>
            </div>

            {error && (
              <Alert
                type="danger"
                title="Login Failed"
                message={error}
                onClose={() => setError('')}
              />
            )}

            <form className="auth-form admin-login-form" onSubmit={handleSubmit}>
              <p>
                Sign in using your administrator credentials.
              </p>

              <div className="form-group">
                <label htmlFor="admin-email">Email Address</label>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  autoComplete="username"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="admin-password">Password</label>
                <input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                  required
                />
              </div>

              <button type="submit" disabled={loading}>
                {loading ? 'Signing in...' : 'Admin Login'}
              </button>
            </form>

          </div>
        </div>
      </div>
    </Container>
  </AuthLayout>
);
};

export default AdminLoginPage;
