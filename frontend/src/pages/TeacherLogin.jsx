
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

import { AuthLayout, Container } from '../components/Layout';
import { Alert } from '../components/Alert';
import { useAuth } from '../context/AuthContext';
import { GOOGLE_CLIENT_ID } from '../services/googleOAuth';

import './Auth.css';

const TeacherLogin = () => {
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuth();

  const [error, setError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      setError('Google did not provide a valid login credential.');
      return;
    }

    setGoogleLoading(true);
    setError('');

    try {
      await loginWithGoogle(
        credentialResponse.credential,
        'TEACHER'
      );

      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        err.message || 'Teacher Google login failed. Please try again.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Google login failed. Please try again.');
    setGoogleLoading(false);
  };

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthLayout>
        <Container>
          <div className="login-page-wrapper">

            <div className="auth-container">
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
                    Sign in using your registered teacher Google account
                  </p>

                  <div className="google-login-container">
                    {googleLoading ? (
                      <p>Signing in with Google...</p>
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
            </div>

          </div>
        </Container>
      </AuthLayout>
    </GoogleOAuthProvider>
  );
};

export default TeacherLogin;
