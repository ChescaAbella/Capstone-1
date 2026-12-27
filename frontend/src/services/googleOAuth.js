
// Google OAuth Configuration
export const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

// Send Google credential to Spring Boot backend
export const verifyGoogleToken = async (googleToken) => {
  try {
    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/auth/google`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: googleToken,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || data.message || 'Google authentication failed.'
      );
    }

    return data;

  } catch (error) {
    throw new Error(error.message || 'Failed to verify Google login.');
  }
};
