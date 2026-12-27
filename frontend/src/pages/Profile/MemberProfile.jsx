
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Alert } from '../../components/Alert';
import '../Profile.css';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const MemberProfile = ({ userId }) => {
  const { user, token, updateUser } = useAuth();

  const currentUserId = userId || user?.id;

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    memberId: '',
    team: '',
    phone: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);

  // Authentication headers for backend requests
  const getAuthHeaders = useCallback((includeContentType = true) => {
    const headers = {
      'X-User-Id': String(currentUserId),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (includeContentType) {
      headers['Content-Type'] = 'application/json';
    }

    return headers;
  }, [currentUserId, token]);

  // Load profile
  const fetchProfile = useCallback(async () => {
    if (!currentUserId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        `${API_BASE}/api/users/${currentUserId}`,
        {
          method: 'GET',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message || `Failed to load profile (${response.status})`
        );
      }

      const data = await response.json();

      setFormData({
        name: data.name || '',
        email: data.email || '',
        memberId: data.memberId || data.studentId || '',
        team: data.team || data.teamCode || '',
        phone: data.phone || '',
      });

      const savedPicture = data.pictureUrl || data.photoUrl || null;
      setAvatarPreview(savedPicture);
      
      updateUser({
        ...data,
        pictureUrl: savedPicture,
      });
    } catch (err) {
      console.error('Profile loading error:', err);
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [currentUserId, getAuthHeaders]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Select profile photo
  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setSelectedFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  // Upload profile photo
  const handleAvatarUpload = async () => {
    if (!selectedFile) return;

    setError('');
    setSuccess('');
    setUploading(true);

    try {
      const formDataObj = new FormData();
      formDataObj.append('photo', selectedFile);

      const response = await fetch(
        `${API_BASE}/api/users/${currentUserId}/photo`,
        {
          method: 'PUT',
          headers: getAuthHeaders(false),
          body: formDataObj,
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message || `Failed to upload photo (${response.status})`
        );
      }

      const updatedProfile = await response.json();

      updateUser(updatedProfile);
      setSuccess('Profile photo updated successfully!');
      setSelectedFile(null);
    } catch (err) {
      console.error('Photo upload error:', err);
      setError(err.message || 'Failed to upload profile photo');
    } finally {
      setUploading(false);
    }
  };

  // Update profile
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (!formData.name || !formData.team) {
      setError('Name and team are required.');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `${API_BASE}/api/users/${currentUserId}`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name: formData.name,
            studentId: formData.memberId,
            team: formData.team,
            phone: formData.phone,
          }),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message || `Failed to update profile (${response.status})`
        );
      }

      const updatedProfile = await response.json();

      updateUser(updatedProfile);
      setSuccess('Profile updated successfully!');
    } catch (err) {
      console.error('Profile update error:', err);
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  // Open deactivate confirmation
  const handleDeactivateAccount = () => {
    setShowDeactivateModal(true);
  };

  // Deactivate account
  const confirmDeactivate = async () => {
    try {
      setError('');
      setSaving(true);

      const response = await fetch(
        `${API_BASE}/api/users/${currentUserId}/deactivate`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message || `Failed to deactivate account (${response.status})`
        );
      }

      setSuccess(
        'Account deactivated successfully. You will be logged out.'
      );

      setTimeout(() => {
        localStorage.clear();
        window.location.href = '/login';
      }, 2000);
    } catch (err) {
      console.error('Account deactivation error:', err);
      setError(err.message || 'Failed to deactivate account');
      setSaving(false);
      setShowDeactivateModal(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-container">
        <div className="profile-loading">
          Loading profile...
        </div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <div className="profile-header">
        <div className="profile-avatar">
          {avatarPreview ? (
            <img src={avatarPreview} alt={formData.name} />
          ) : (
            <div className="avatar-placeholder">
              {formData.name?.charAt(0)?.toUpperCase() || '?'}
            </div>
          )}
        </div>

        <div className="profile-info">
          <h2>{formData.name || 'Member'}</h2>
          <p className="profile-email">{formData.email}</p>
          <span className="profile-role-badge">
            {user?.role || 'Student'}
          </span>
        </div>

        <div className="profile-avatar-actions">
          <label className="upload-avatar-label">
            Change photo
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              style={{ display: 'none' }}
            />
          </label>

          {selectedFile && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleAvatarUpload}
              disabled={uploading}
            >
              {uploading ? 'Uploading...' : 'Save Photo'}
            </Button>
          )}
        </div>
      </div>

      <div className="profile-content">
        <div className="profile-form-section">
          {error && (
            <Alert
              type="danger"
              title="Error"
              message={error}
              onClose={() => setError('')}
            />
          )}

          {success && (
            <Alert
              type="success"
              title="Success"
              message={success}
              onClose={() => setSuccess('')}
            />
          )}

          <form onSubmit={handleSubmit} className="profile-form">
            <div className="form-section">
              <h3>Personal Information</h3>

              <Input
                label="Full Name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                disabled={saving}
                required
              />

              <Input
                label="Email Address"
                type="email"
                name="email"
                value={formData.email}
                disabled
              />

              <Input
              label="Student ID"
              type="text"
              name="memberId"
  value={formData.memberId}
  onChange={handleChange}
  placeholder="Enter your Student ID"
  disabled={saving}
/>

              <Input
                label="Team"
                type="text"
                name="team"
                value={formData.team}
                onChange={handleChange}
                placeholder="Your assigned team"
                disabled={saving}
                required
              />

              <Input
                label="Phone Number"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
                disabled={saving}
              />
            </div>

            <div className="form-actions">
              <Button
                type="submit"
                variant="primary"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>

              <Button
                type="button"
                variant="danger"
                onClick={handleDeactivateAccount}
                disabled={saving}
                //style={{ marginTop: '10px' }}
              >
                Deactivate My Account
              </Button>
            </div>
          </form>
        </div>

        <div className="profile-status">
          <div className="status-item">
            <span className="status-label">Status:</span>
            <span className="status-badge active">Active</span>
          </div>

          <div className="status-item">
            <span className="status-label">Role:</span>
            <span>{user?.role || 'STUDENT'}</span>
          </div>

          <div className="status-item">
            <span className="status-label">Team:</span>
            <span className="team-code">
              {formData.team || 'Not set'}
            </span>
          </div>
        </div>
      </div>

      {/* Deactivate Account Modal */}
      {showDeactivateModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowDeactivateModal(false)}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Deactivate Account</h2>

            <p>
              Are you sure you want to deactivate your account?
              You will be logged out and cannot access the system
              until reactivated by an administrator.
            </p>

            <div className="modal-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowDeactivateModal(false)}
                disabled={saving}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="danger"
                onClick={confirmDeactivate}
                disabled={saving}
              >
                {saving ? 'Deactivating...' : 'Deactivate'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberProfile;
