
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Alert } from '../../components/Alert';
import '../Profile.css';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// Safely read backend responses
const readApiResponse = async (response, fallbackMessage) => {
  const responseText = await response.text();
  let data = {};

  if (responseText.trim()) {
    try {
      data = JSON.parse(responseText);
    } catch {
      if (!response.ok) {
        throw new Error(responseText);
      }

      throw new Error('The server returned an invalid response.');
    }
  }

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      responseText ||
      fallbackMessage
    );
  }

  return data;
};

const ManagerProfile = ({ userId }) => {
  const { user, token, updateUser } = useAuth();

  const profileUserId = userId || user?.id;

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    facultyId: '',
    department: '',
    pictureUrl: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [photoPreview, setPhotoPreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Authentication headers
  const getAuthHeaders = useCallback(() => ({
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(profileUserId
      ? { 'X-User-Id': String(profileUserId) }
      : {}),
  }), [profileUserId, token]);

  // Load teacher profile
  const fetchProfile = useCallback(async () => {
    if (!profileUserId) {
      setLoading(false);
      setError('Unable to identify your account.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        `${API_BASE_URL}/api/users/${profileUserId}`,
        {
          method: 'GET',
          headers: getAuthHeaders(),
          cache: 'no-store',
        }
      );

      const data = await readApiResponse(
        response,
        'Failed to load profile.'
      );

      setFormData({
        name: data.name || '',
        email: data.email || '',
        facultyId: data.facultyId || '',
        department: data.department || '',
        pictureUrl: data.photoUrl || data.pictureUrl || '',
      });
    } catch (err) {
      setError(err.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  }, [profileUserId, getAuthHeaders]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Release temporary preview image
  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  // Handle form input changes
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

    setError('');
    setSuccess('');

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Only JPEG, PNG, and WebP images are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Profile photo must not exceed 5 MB.');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  // Upload selected profile photo
  const handleAvatarUpload = async () => {
    if (!selectedFile || !profileUserId) return;

    setError('');
    setSuccess('');
    setUploading(true);

    try {
      const uploadData = new FormData();
      uploadData.append('photo', selectedFile);

      const response = await fetch(
        `${API_BASE_URL}/api/users/${profileUserId}/photo`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: uploadData,
        }
      );

      const data = await readApiResponse(
        response,
        'Failed to upload photo.'
      );

      const updatedUser = {
        ...data,
        pictureUrl: data.photoUrl || data.pictureUrl || '',
      };

      setFormData((previous) => ({
        ...previous,
        pictureUrl:
          updatedUser.pictureUrl || previous.pictureUrl,
      }));

      if (typeof updateUser === 'function') {
        updateUser(updatedUser);
      }

      setSelectedFile(null);
      setPhotoPreview(null);
      setSuccess('Profile photo updated successfully!');
    } catch (err) {
      setError(err.message || 'Failed to upload photo.');
    } finally {
      setUploading(false);
    }
  };

  // Update teacher profile
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (!formData.name.trim()) {
      setError('Full name is required.');
      return;
    }

    if (formData.name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/users/${profileUserId}`,
        {
          method: 'PUT',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name.trim(),
            facultyId: formData.facultyId.trim(),
            department: formData.department.trim(),
          }),
        }
      );

      const data = await readApiResponse(
        response,
        'Failed to update profile.'
      );

      const updatedUser = {
        ...data,
        pictureUrl:
          data.photoUrl ||
          data.pictureUrl ||
          formData.pictureUrl,
      };

      setFormData((previous) => ({
        ...previous,
        name: data.name || previous.name,
        email: data.email || previous.email,
        facultyId: data.facultyId ?? previous.facultyId,
        department: data.department ?? previous.department,
        pictureUrl: updatedUser.pictureUrl,
      }));

      if (typeof updateUser === 'function') {
        updateUser(updatedUser);
      }

      setSuccess('Profile updated successfully!');
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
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
          {photoPreview || formData.pictureUrl ? (
            <img
              src={photoPreview || formData.pictureUrl}
              alt={formData.name || 'Teacher profile'}
            />
          ) : (
            <div className="avatar-placeholder">
              {formData.name?.charAt(0)?.toUpperCase() || '?'}
            </div>
          )}
        </div>

        <div className="profile-info">
          <h2>{formData.name || 'Teacher'}</h2>
          <p className="profile-email">{formData.email}</p>
          <span className="profile-role-badge">
            Teacher
          </span>
        </div>

        <div className="profile-avatar-actions">
          <label className="upload-avatar-label">
            Change photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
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
                label="Google Email"
                type="email"
                name="email"
                value={formData.email}
                disabled
              />

              <Input
                label="Faculty ID (Optional)"
                type="text"
                name="facultyId"
                value={formData.facultyId}
                onChange={handleChange}
                placeholder="Enter your faculty ID"
                disabled={saving}
              />

              <Input
                label="Department (Optional)"
                type="text"
                name="department"
                value={formData.department}
                onChange={handleChange}
                placeholder="Enter your department"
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
            </div>
          </form>
        </div>

        <div className="profile-status">
          <div className="status-item">
            <span className="status-label">Role:</span>
            <span>Teacher</span>
          </div>

          <div className="status-item">
            <span className="status-label">Faculty ID:</span>
            <span className="team-code">
              {formData.facultyId || 'Not provided'}
            </span>
          </div>

          <div className="status-item">
            <span className="status-label">Department:</span>
            <span className="team-code">
              {formData.department || 'Not provided'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManagerProfile;
