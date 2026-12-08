
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

import { AuthLayout, Container } from '../components/Layout';
import { Alert } from '../components/Alert';
import { useAuth } from '../context/AuthContext';

import './Auth.css';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const TeacherLogin = () => {
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuth();

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      setError('Google sign-in failed. Please try again.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await loginWithGoogle(
        credentialResponse.credential,
        'TEACHER'
      );

      

      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Teacher Google login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Google sign-in was unsuccessful. Please try again.');
  };

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthLayout>
        <Container>
          <div className="auth-card">
            <div className="auth-header">
              <h1>📦 DeliverEase</h1>
              <p>Teacher Login</p>
            </div>

            {error && (
              <Alert
                type="danger"
                title="Login Failed"
                message={error}
                onClose={() => setError('')}
              />
            )}

            <div className="auth-form">
              <p>
                Sign in using your registered teacher Google account.
              </p>

              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                {loading ? (
                  <p>Signing in...</p>
                ) : (
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleError}
                    theme="outline"
                    size="large"
                    width={300}
                  />
                )}
              </div>
            </div>
          </div>
        </Container>
      </AuthLayout>
    </GoogleOAuthProvider>
  );
};

export default TeacherLogin;
