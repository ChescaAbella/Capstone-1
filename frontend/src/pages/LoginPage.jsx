
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

import { AuthLayout, Container } from '../components/Layout';
import { Alert } from '../components/Alert';
import { useAuth } from '../context/AuthContext';
import { GOOGLE_CLIENT_ID } from '../services/googleOAuth';

import './Auth.css';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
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
      await loginWithGoogle(credentialResponse.credential, 'STUDENT');

      const returnTo = location.state?.from;
      const destination = returnTo
        ? `${returnTo.pathname}${returnTo.search || ''}${returnTo.hash || ''}`
        : '/dashboard';

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Google login failed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Google login failed. Please try again.');
    setGoogleLoading(false);
  };

  return (
    <AuthLayout>
      <Container>
        <div className="login-page-wrapper">

          {/* Welcome message outside the login card */}
          <div className="login-welcome">
            <h1>Welcome!</h1>
            <p>Sign in to continue to DeliverEase.</p>
          </div>

          {/* Original white login card */}
          <div className="auth-container">
            <div className="auth-card">

              <div className="auth-header">
                <h1>📦 DeliverEase</h1>
                <p>Intelligent Deliverable Submission & Tracking System</p>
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
                <p>Use your institutional Google email to continue.</p>

                {GOOGLE_CLIENT_ID &&
                GOOGLE_CLIENT_ID !== 'YOUR_GOOGLE_CLIENT_ID' ? (
                  <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                    <div className="google-login-container">
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={handleGoogleError}
                        theme="outline"
                        size="large"
                        width={300}
                      />
                    </div>
                  </GoogleOAuthProvider>
                ) : (
                  <div className="auth-notice">
                    <p>
                      Google OAuth is not configured.
                      Please set VITE_GOOGLE_CLIENT_ID in your frontend environment.
                    </p>
                  </div>
                )}

                {googleLoading && (
                  <p>Signing in with Google...</p>
                )}
              </div>

            </div>
          </div>

        </div>
      </Container>
    </AuthLayout>
  );
};

export default LoginPage;
