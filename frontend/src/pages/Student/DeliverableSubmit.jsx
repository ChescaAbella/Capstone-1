
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import './DeliverableSubmit.css';

export const DeliverableSubmitPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { user, token } = useAuth();

  const [deliverable, setDeliverable] = useState(null);

  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');

  const [existingFileName, setExistingFileName] = useState('');
  const [existingFileUrl, setExistingFileUrl] = useState('');

  const [isEditing, setIsEditing] = useState(false);

  const [loading, setLoading] = useState(false);
  const [assignmentLoading, setAssignmentLoading] = useState(true);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [dragActive, setDragActive] = useState(false);

  const API_BASE =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

  const getAuthHeaders = (extraHeaders = {}) => ({
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    'X-User-Id': String(user?.id || ''),
    ...extraHeaders,
  });

  // Read backend responses safely
  const readResponse = async (response) => {
    const text = await response.text();

    if (!text) return {};

    try {
      return JSON.parse(text);
    } catch {
      return { message: text };
    }
  };

  // Load assignment details and the student's existing submission
  const fetchDeliverable = useCallback(async () => {
    if (!user?.id || !token) {
      setError('Please log in using your authorized Google account.');
      setAssignmentLoading(false);
      return;
    }

    try {
      setAssignmentLoading(true);
      setError('');

      // Get assignment details
      const response = await fetch(
        `${API_BASE}/api/submissions/${id}`,
        {
          method: 'GET',
          headers: getAuthHeaders(),
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Unable to load assignment.'
        );
      }

      // Get student-specific submission information
      let studentSubmission = {};

      const submissionsResponse = await fetch(
        `${API_BASE}/api/submissions/available`,
        {
          method: 'GET',
          headers: getAuthHeaders(),
        }
      );

      if (submissionsResponse.ok) {
        const submissionsData = await submissionsResponse.json();

        if (Array.isArray(submissionsData)) {
          studentSubmission =
            submissionsData.find(
              (item) => String(item.id) === String(id)
            ) || {};
        }
      }

      const assignmentData = {
        ...data,
        studentSubmissionStatus:
          studentSubmission.studentSubmissionStatus ||
          data.studentSubmissionStatus ||
          'NOT_SUBMITTED',

        studentFileName:
          studentSubmission.studentFileName ||
          studentSubmission.fileName ||
          data.studentFileName ||
          data.fileName ||
          '',

        studentFileUrl:
          studentSubmission.studentFileUrl ||
          studentSubmission.fileUrl ||
          data.studentFileUrl ||
          data.fileUrl ||
          '',
      };

      setDeliverable(assignmentData);

      setExistingFileName(assignmentData.studentFileName);
      setExistingFileUrl(assignmentData.studentFileUrl);

    } catch (err) {
      setDeliverable(null);
      setError(err.message || 'Failed to load assignment.');
    } finally {
      setAssignmentLoading(false);
    }
  }, [API_BASE, id, user?.id, token]);

  useEffect(() => {
    fetchDeliverable();
  }, [fetchDeliverable]);

  const handleGoBack = () => {
    navigate('/student/assignments');
  };

  // Get allowed file extensions
  const getAllowedExtensions = () => {
    let types = deliverable?.allowedFileTypes;

    if (!types) return [];

    if (Array.isArray(types)) {
      return types.map(type =>
        String(type).trim().replace(/^\./, '').toLowerCase()
      );
    }

    return String(types)
      .replace(/[\[\]"']/g, '')
      .split(',')
      .map(type =>
        type.trim().replace(/^\./, '').toLowerCase()
      )
      .filter(Boolean);
  };

  const getMaxFileSize = () =>
    Number(deliverable?.maxFileSizeMb || 50);

  // Validate selected file
  const validateAndSetFile = (selectedFile) => {
    setError('');
    setSuccess('');

    if (!selectedFile) return;

    const maxSizeMb = getMaxFileSize();
    const maxSizeBytes = maxSizeMb * 1024 * 1024;

    const extension = selectedFile.name
      .split('.')
      .pop()
      .toLowerCase();

    const allowedTypes = getAllowedExtensions();

    if (!allowedTypes.includes(extension)) {
      setError(
        `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`
      );
      setFile(null);
      setFileName('');
      return;
    }

    if (selectedFile.size > maxSizeBytes) {
      setError(`File size exceeds the ${maxSizeMb} MB limit.`);
      setFile(null);
      setFileName('');
      return;
    }

    setFile(selectedFile);
    setFileName(selectedFile.name);
  };

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files?.[0];

    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();

    setDragActive(false);

    const droppedFile = e.dataTransfer.files?.[0];

    if (droppedFile) {
      validateAndSetFile(droppedFile);
    }
  };

  // Upload a new file or replace the previous submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setError('Please select a file to submit.');
      return;
    }

    if (!user?.id || !token) {
      setError('Your login session is missing. Please log in again.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(
        `${API_BASE}/api/submissions/${id}/upload`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: formData,
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          'Failed to upload submission.'
        );
      }

      setSuccess(
        isEditing
          ? 'Your submission was updated successfully!'
          : 'Your assignment was submitted successfully!'
      );

      setFile(null);
      setFileName('');
      setIsEditing(false);

      // Refresh assignment and student submission details
      await fetchDeliverable();

    } catch (err) {
      setError(err.message || 'Failed to submit file. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Cancel editing and keep the existing submitted file
  const handleCancelEdit = () => {
    setFile(null);
    setFileName('');
    setIsEditing(false);
    setError('');
    setSuccess('');
  };

  if (assignmentLoading) {
    return (
      <DashboardLayout>
        <div className="deliverable-submit-page">
          <p>Loading assignment details...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (!deliverable) {
    return (
      <div style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f1f5f9',
        padding: '30px',
        boxSizing: 'border-box'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '520px',
          backgroundColor: '#ffffff',
          padding: '35px',
          borderRadius: '18px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 10px 35px rgba(0,0,0,0.10)',
          textAlign: 'center',
          boxSizing: 'border-box'
        }}>
          <div style={{
            textAlign: 'left',
            fontSize: '20px',
            fontWeight: 'bold',
            marginBottom: '25px'
          }}>
          </div>

          <div style={{
            width: '85px',
            height: '85px',
            borderRadius: '50%',
            backgroundColor: '#fee2e2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '40px',
            margin: '0 auto 25px'
          }}>
            🔒
          </div>

          <h1 style={{
            fontSize: '26px',
            color: '#1e293b',
            marginBottom: '12px'
          }}>
            Assignment Unavailable
          </h1>

          <p style={{
            color: '#64748b',
            fontSize: '15px',
            marginBottom: '28px'
          }}>
            You don't have access to this assignment.
          </p>

          <div style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '20px',
            textAlign: 'left'
          }}>
            <strong style={{ color: '#334155' }}>
              ⚠️ Team Access Restriction
            </strong>

            <p style={{
              color: '#64748b',
              fontSize: '14px',
              lineHeight: '1.7',
              marginBottom: 0
            }}>
              This assignment is assigned to a different team
              and is not available to your account.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const allowedTypes = getAllowedExtensions();
  const maxFileSizeMb = getMaxFileSize();

  const hasSubmittedFile = Boolean(existingFileName);

  return (
    <DashboardLayout>
      <div className="deliverable-submit-page">

        <div className="submit-header">
          <button className="back-btn" onClick={handleGoBack}>
            ← Back to Assignments
          </button>

          <h1>{deliverable.title || 'Submit Deliverable'}</h1>
        </div>

        <div className="submit-container">
          <div className="submit-card">

            <div className="assignment-details">

              <div className="detail-section">
                <h3>Assignment Details</h3>

                <div className="details-grid">

                  <div className="detail-item">
                    <label>Title:</label>
                    <p>{deliverable.title || 'N/A'}</p>
                  </div>

                  <div className="detail-item">
                    <label>Deadline:</label>
                    <p>
                      {deliverable.dueDate
                        ? new Date(deliverable.dueDate).toLocaleString()
                        : 'N/A'}
                    </p>
                  </div>

                  <div className="detail-item">
                    <label>Status:</label>
                    <p>
                      <span className="status-label">
                        {deliverable.isPublished ? 'PUBLISHED' : 'DRAFT'}
                      </span>
                    </p>
                  </div>

                </div>

                <div className="detail-description">
                  <label>Description:</label>
                  <p>
                    {deliverable.description || 'No description provided'}
                  </p>
                </div>
              </div>

              <hr className="divider" />

              <div className="detail-section">
                <h3>📤 Upload File</h3>

                {error && (
                  <div className="alert alert-error">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="alert alert-success">
                    {success}
                  </div>
                )}

                {/* Previously submitted file */}
                {hasSubmittedFile && (
                  <div className="file-preview">

                    <div className="file-info">
                      <span className="file-icon">📄</span>

                      <div className="file-details">
                        <p className="file-name">
                          {existingFileName}
                        </p>

                        <p className="file-size">
                          Previously submitted file
                        </p>
                      </div>
                    </div>

                    {existingFileUrl && (
                      <a
                        href={existingFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View File
                      </a>
                    )}

                  </div>
                )}
                <div style={{ marginBottom: '16px' }}>
  {/* Your uploaded file content */}
</div>
                {/* Edit Submission button */}
                {hasSubmittedFile && !isEditing && (
                  <button
                    type="button"
                    className="submit-btn"
                    onClick={() => {
                      setIsEditing(true);
                      setError('');
                      setSuccess('');
                    }}
                  >
                    Edit Submission
                  </button>
                )}

                {/* Upload form: shown before submission or during editing */}
                {(!hasSubmittedFile || isEditing) && (
                  <form onSubmit={handleSubmit} className="upload-form">

                    {isEditing && (
                      <p>
                        Choose a new file to replace your previous submission.
                      </p>
                    )}

                    <div
                      className={`drop-zone ${dragActive ? 'active' : ''}`}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >

                      <input
                        type="file"
                        id="file-input"
                        onChange={handleFileSelect}
                        disabled={loading}
                        className="file-input"
                      />

                      <label
                        htmlFor="file-input"
                        className="drop-zone-label"
                      >
                        <div className="drop-icon">📁</div>

                        <div className="drop-text">
                          <p className="drop-title">
                            {file
                              ? `Selected: ${fileName}`
                              : 'Drop file here or click to select'}
                          </p>

                          <p className="drop-subtitle">
                            Supported: {allowedTypes.join(', ').toUpperCase()}
                            {' '} (Max {maxFileSizeMb} MB)
                          </p>
                        </div>

                      </label>
                    </div>

                    {file && (
                      <div className="file-preview">

                        <div className="file-info">
                          <span className="file-icon">📄</span>

                          <div className="file-details">
                            <p className="file-name">{fileName}</p>

                            <p className="file-size">
                              {(file.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="remove-btn"
                          disabled={loading}
                          onClick={() => {
                            setFile(null);
                            setFileName('');
                          }}
                        >
                          ✕
                        </button>

                      </div>
                    )}

                    <button
                      type="submit"
                      className="submit-btn"
                      disabled={!file || loading || !deliverable.isPublished}
                    >
                      {loading
                        ? '⏳ Uploading...'
                        : isEditing
                          ? '✓ Save Changes'
                          : '✓ Submit'}
                    </button>

                    {isEditing && (
                      <button
                        type="button"
                        className="back-btn"
                        onClick={handleCancelEdit}
                        disabled={loading}
                      >
                        Cancel
                      </button>
                    )}

                    {!deliverable.isPublished && (
                      <p>This assignment has not been published yet.</p>
                    )}

                  </form>
                )}

              </div>

            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DeliverableSubmitPage;
