import { useState, useEffect, useCallback } from 'react';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Alert } from '../../components/Alert';
import { useAuth } from '../../context/AuthContext';
import './Submissions.css';

const Submissions = () => {
  const { user, token } = useAuth();

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdAssignment, setCreatedAssignment] = useState(null);
  const [assignmentLink, setAssignmentLink] = useState('');

  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: '',
    dueTime: '',
    submissionType: 'INDIVIDUAL',
    teamCode: '',
    allowLateSubmission: false,
    maxFileSizeMb: 50,
    allowedFileTypes: 'pdf,doc,docx,xlsx,xls,txt,zip,pptx',
    isPublished: false,
  });

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);

  // Student grading states
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [studentSubmissions, setStudentSubmissions] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [savingGrade, setSavingGrade] = useState(false);

  const [gradeData, setGradeData] = useState({
    grade: '',
    feedback: '',
  });

  const API_BASE =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

  // Common headers for authenticated API requests
  const getAuthHeaders = (extraHeaders = {}) => ({
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    'X-User-Id': String(user?.id || ''),
    ...extraHeaders,
  });

  // Fetch teacher assignments
  const fetchSubmissions = useCallback(async () => {
    if (!user?.id || !token) {
      setError('Your login session is missing. Please log in again.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        `${API_BASE}/api/submissions/my-submissions`,
        {
          method: 'GET',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message || `Failed to fetch submissions (${response.status})`
        );
      }

      const data = await response.json();
      setSubmissions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch submissions');
    } finally {
      setLoading(false);
    }
  }, [API_BASE, user?.id, token]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  // Fetch student submissions for an assignment
  const fetchStudentSubmissions = async (submissionId) => {
    try {
      setError('');
      setSuccess('');
      setLoadingStudents(true);

      setStudentSubmissions([]);
      setSelectedSubmission(submissionId);
      setSelectedStudent(null);
      setGradeData({ grade: '', feedback: '' });

      const response = await fetch(
        `${API_BASE}/api/submissions/${submissionId}/student-submissions`,
        {
          method: 'GET',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message || `Failed to fetch student submissions (${response.status})`
        );
      }

      const data = await response.json();
      setStudentSubmissions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch student submissions');
      setSelectedSubmission(null);
    } finally {
      setLoadingStudents(false);
    }
  };

  // Handle assignment form changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  // Handle grading form changes
  const handleGradeInputChange = (e) => {
    const { name, value } = e.target;

    setGradeData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Create or update assignment
  const handleCreateOrUpdate = async () => {
    setError('');
    setSuccess('');

    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }

    if (!formData.dueDate) {
      setError('Due date is required');
      return;
    }

    try {
      const dueDatetime =
        `${formData.dueDate}T${formData.dueTime || '23:59'}:00`;

      const payload = {
        ...formData,
        dueDate: dueDatetime,
        maxFileSizeMb: Number(formData.maxFileSizeMb),
      };

      const isEditing = Boolean(editingId);

      const url = isEditing
        ? `${API_BASE}/api/submissions/${editingId}`
        : `${API_BASE}/api/submissions`;

      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || 'Failed to save assignment');
      }

      const responseText = await response.text();

      let savedAssignment = null;

      if (responseText) {
        try {
          savedAssignment = JSON.parse(responseText);
        } catch {
          throw new Error(
            'The server returned an unexpected response. Please check your assignment list.'
          );
        }
      }

      if (isEditing) {
        setSuccess('Assignment updated successfully');
        resetForm();
        await fetchSubmissions();
        return;
      }

      if (!savedAssignment?.id) {
        await fetchSubmissions();

        throw new Error(
          'The assignment may have been saved, but the server did not return its ID. Please check your assignment list.'
        );
      }

      const assignment = {
        ...payload,
        ...savedAssignment,
      };

      setCreatedAssignment(assignment);

      const link =
        `${window.location.origin}/student/deliverables/${savedAssignment.id}`;

      setAssignmentLink(link);

      resetForm();
      await fetchSubmissions();

      setShowSuccessModal(true);
    } catch (err) {
      setError(err.message || 'Failed to save assignment');
    }
  };

  // Copy the generated link from the success modal
  const handleCopyGeneratedLink = async () => {
    try {
      await navigator.clipboard.writeText(assignmentLink);
      setSuccess('Assignment link copied successfully!');
    } catch {
      setError(
        'Unable to copy automatically. Please select and copy the link manually.'
      );
    }
  };

  // Publish assignment
  const handlePublish = async (submissionId) => {
    try {
      setError('');

      const response = await fetch(
        `${API_BASE}/api/submissions/${submissionId}/publish`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || 'Failed to publish assignment');
      }

      setSuccess('Assignment published successfully');
      await fetchSubmissions();
    } catch (err) {
      setError(err.message);
    }
  };

  // Generate and copy student submission link
  const handleCopySubmissionLink = async (submissionId) => {
    const link =
      `${window.location.origin}/student/deliverables/${submissionId}`;

    try {
      await navigator.clipboard.writeText(link);
      setSuccess('Submission link copied successfully!');
    } catch {
      setError('Unable to copy link. Please copy it manually: ' + link);
    }
  };

  // Delete assignment
  const handleDelete = async (submissionId) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) {
      return;
    }

    try {
      setError('');

      const response = await fetch(
        `${API_BASE}/api/submissions/${submissionId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || 'Failed to delete assignment');
      }

      setSuccess('Assignment deleted successfully');
      setStudentSubmissions([]);
      setSelectedSubmission(null);
      setSelectedAssignment(null);
      setShowAssignmentModal(false);
      setSelectedStudent(null);

      await fetchSubmissions();
      setShowCreateForm(false);
    } catch (err) {
      setError(err.message);
    }
  };

  // Open grade modal for a student
  const handleOpenGradeModal = (student) => {
    setError('');
    setSelectedStudent(student);

    setGradeData({
      grade:
        student.grade !== null && student.grade !== undefined
          ? String(student.grade)
          : '',
      feedback: student.feedback || '',
    });
  };

  // Close grade modal
  const handleCloseGradeModal = () => {
    setSelectedStudent(null);
    setGradeData({
      grade: '',
      feedback: '',
    });
    setError('');
  };

  // Submit student grade
  const handleSubmitGrade = async () => {
    if (
      gradeData.grade === '' ||
      !Number.isFinite(Number(gradeData.grade)) ||
      Number(gradeData.grade) < 0 ||
      Number(gradeData.grade) > 100
    ) {
      setError('Please enter a grade between 0 and 100');
      return;
    }

    if (!selectedStudent) return;

    try {
      setError('');
      setSavingGrade(true);

      const params = new URLSearchParams({
        grade: gradeData.grade,
        feedback: gradeData.feedback || '',
      });

      const response = await fetch(
        `${API_BASE}/api/submissions/student-submissions/${selectedStudent.id}/grade?${params}`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || 'Failed to submit grade');
      }

      setSelectedStudent(null);
      setGradeData({ grade: '', feedback: '' });
      setSuccess('Grade submitted successfully');

      if (selectedSubmission) {
        await fetchStudentSubmissions(selectedSubmission);
      }

      await fetchSubmissions();
    } catch (err) {
      setError(err.message || 'Failed to submit grade');
    } finally {
      setSavingGrade(false);
    }
  };

  // Reset assignment form
  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      dueDate: '',
      dueTime: '',
      submissionType: 'INDIVIDUAL',
      teamCode: '',
      allowLateSubmission: false,
      maxFileSizeMb: 50,
      allowedFileTypes: 'pdf,doc,docx,xlsx,xls,txt,zip,pptx',
      isPublished: false,
    });

    setEditingId(null);
    setShowCreateForm(false);
  };

  // Open assignment details modal
  const handleViewAssignment = (submission) => {
    setSelectedAssignment(submission);
    setShowAssignmentModal(true);
  };

  // Edit existing assignment
  const handleEdit = (submission) => {
    setShowAssignmentModal(false);
    setSelectedAssignment(null);

    const dueDateTime = new Date(submission.dueDate);

    setFormData({
      title: submission.title,
      description: submission.description || '',
      dueDate: dueDateTime.toISOString().split('T')[0],
      dueTime: dueDateTime.toTimeString().split(' ')[0].slice(0, 5),
      submissionType: submission.submissionType,
      teamCode: submission.teamCode || '',
      allowLateSubmission: submission.allowLateSubmission,
      maxFileSizeMb: submission.maxFileSizeMb,
      allowedFileTypes: submission.allowedFileTypes,
      isPublished: submission.isPublished,
    });

    setEditingId(submission.id);
    setShowCreateForm(true);
  };

  // Format date for assignment details
  const formatDueDate = (dateValue) => {
    if (!dateValue) return 'Not specified';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return 'Not specified';

    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Format time for assignment details
  const formatDueTime = (dateValue) => {
    if (!dateValue) return 'Not specified';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return 'Not specified';

    return date.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  // Students who submitted or have already been graded
  const submittedStudents = studentSubmissions.filter(
    (student) =>
      student.submissionStatus === 'SUBMITTED' ||
      student.submissionStatus === 'GRADED'
  );

  return (
    <div className="submissions-management">

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError('')}
        />
      )}

      {success && (
        <Alert
          type="success"
          message={success}
          onClose={() => setSuccess('')}
        />
      )}

      {/* Create/Edit Assignment Modal */}
      {showCreateForm && (
        <div className="modal-overlay">
          <div className="form-section create-assignment-modal">

            <div className="form-header">
              <h2>
                {editingId ? 'Edit Assignment' : 'Create New Assignment'}
              </h2>

              <button
                type="button"
                className="close-btn"
                onClick={resetForm}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="form-grid">

              <Input
                label="Title *"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g., Project Proposal"
                required
              />

              <div className="form-group">
                <label>Description</label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Assignment details and requirements..."
                  rows="4"
                />
              </div>

              <div className="date-time-row">
                <Input
                  label="Due Date *"
                  name="dueDate"
                  type="date"
                  value={formData.dueDate}
                  onChange={handleInputChange}
                  required
                />

                <Input
                  label="Due Time"
                  name="dueTime"
                  type="time"
                  value={formData.dueTime}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Submission Type</label>

                <select
                  name="submissionType"
                  value={formData.submissionType}
                  onChange={handleInputChange}
                >
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="TEAM">Team</option>
                </select>
              </div>

              <Input
                label="Team Code (leave empty for all teams)"
                name="teamCode"
                value={formData.teamCode}
                onChange={handleInputChange}
                placeholder="e.g., TEAM-A"
              />

              <Input
                label="Max File Size (MB)"
                name="maxFileSizeMb"
                type="number"
                value={formData.maxFileSizeMb}
                onChange={handleInputChange}
                min="1"
                max="500"
              />

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    name="allowLateSubmission"
                    checked={formData.allowLateSubmission}
                    onChange={handleInputChange}
                  />
                  Allow Late Submissions
                </label>
              </div>

              <div className="form-group">
                <label>Allowed File Types (comma-separated)</label>

                <input
                  type="text"
                  name="allowedFileTypes"
                  value={formData.allowedFileTypes}
                  onChange={handleInputChange}
                  placeholder="pdf,doc,docx,xlsx,txt,zip"
                />
              </div>

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    name="isPublished"
                    checked={formData.isPublished}
                    onChange={handleInputChange}
                  />
                  Publish Now (visible to students)
                </label>
              </div>

            </div>

            <div className="form-actions">
              <Button
                onClick={handleCreateOrUpdate}
                variant="primary"
              >
                {editingId ? 'Update Assignment' : 'Create Assignment'}
              </Button>

              <Button
                onClick={resetForm}
                variant="secondary"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Assignment Created Successfully Modal */}
      {showSuccessModal && createdAssignment && (
        <div className="modal-overlay success-modal-overlay">
          <div className="success-modal">

            <div className="success-modal-header">
              <h2>Assignment created successfully!</h2>

              <button
                type="button"
                className="close-btn"
                onClick={() => setShowSuccessModal(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="success-modal-content">

              <div className="general-link-section">
                <h3>General Assignment Link</h3>

                <p className="link-subtitle">
                  Share this link with students. Only authorized students with
                  institutional accounts can access it.
                </p>

                <div className="generated-link-row">
                  <input
                    type="text"
                    value={assignmentLink}
                    readOnly
                    onFocus={(e) => e.target.select()}
                    aria-label="General assignment link"
                  />

                  <Button
                    onClick={handleCopyGeneratedLink}
                    variant="primary"
                  >
                    Copy
                  </Button>
                </div>

                {!createdAssignment.isPublished && (
                  <p className="draft-link-notice">
                    This assignment is currently a draft. Students will be able
                    to access it through this link after you publish it.
                  </p>
                )}
              </div>

              <div className="assignment-details-section">
                <h3>Assignment Details</h3>

                <div className="assignment-details-grid">

                  <div className="detail-item">
                    <span className="detail-label">Assignment Title</span>
                    <span className="detail-value">
                      {createdAssignment.title || 'Not specified'}
                    </span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Description</span>
                    <span className="detail-value">
                      {createdAssignment.description || 'No description'}
                    </span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Submission Type</span>
                    <span className="detail-value">
                      {createdAssignment.submissionType === 'TEAM'
                        ? 'Team'
                        : 'Individual'}
                    </span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Due Date</span>
                    <span className="detail-value">
                      {formatDueDate(createdAssignment.dueDate)}
                    </span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Due Time</span>
                    <span className="detail-value">
                      {formatDueTime(createdAssignment.dueDate)}
                    </span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Maximum File Size</span>
                    <span className="detail-value">
                      {createdAssignment.maxFileSizeMb || 50} MB
                    </span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Allowed File Types</span>
                    <span className="detail-value">
                      {createdAssignment.allowedFileTypes || 'Not specified'}
                    </span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Late Submission Policy</span>
                    <span className="detail-value">
                      {createdAssignment.allowLateSubmission
                        ? 'Late submissions are allowed'
                        : 'Late submissions are not allowed'}
                    </span>
                  </div>

                </div>
              </div>

            </div>

            <div className="success-modal-actions">
              <Button
                onClick={() => setShowSuccessModal(false)}
                variant="primary"
              >
                Done
              </Button>
            </div>

          </div>
        </div>
      )}

      {/* View Assignment Details Modal */}
      {showAssignmentModal && selectedAssignment && (
        <div className="modal-overlay">
          <div
            className="form-section"
            style={{
              width: 'min(600px, 92vw)',
              maxHeight: '85vh',
              overflowY: 'auto',
              background: 'var(--bg-secondary)',
              padding: '24px',
              borderRadius: '12px',
            }}
          >
            <div className="form-header">
              <h2>Assignment Details</h2>

              <button
                type="button"
                className="close-btn"
                onClick={() => {
                  setShowAssignmentModal(false);
                  setSelectedAssignment(null);
                }}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div style={{ display: 'grid', gap: '16px', marginTop: '16px' }}>
              <div>
                <span className="detail-label">Title</span>
                <p className="detail-value" style={{ overflowWrap: 'anywhere' }}>
                  {selectedAssignment.title || 'Not specified'}
                </p>
              </div>

              <div>
                <span className="detail-label">Description</span>
                <p
                  className="detail-value"
                  style={{
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                    wordBreak: 'break-word',
                    lineHeight: 1.6,
                    marginTop: '6px',
                  }}
                >
                  {selectedAssignment.description || 'No description'}
                </p>
              </div>

              <div>
                <span className="detail-label">Due Date</span>
                <p className="detail-value">
                  {formatDueDate(selectedAssignment.dueDate)}
                </p>
              </div>

              <div>
                <span className="detail-label">Due Time</span>
                <p className="detail-value">
                  {formatDueTime(selectedAssignment.dueDate)}
                </p>
              </div>

              <div>
                <span className="detail-label">Submission Type</span>
                <p className="detail-value">
                  {selectedAssignment.submissionType === 'TEAM'
                    ? 'Team'
                    : 'Individual'}
                </p>
              </div>

              <div>
                <span className="detail-label">Team Code</span>
                <p className="detail-value">
                  {selectedAssignment.teamCode || 'All Teams'}
                </p>
              </div>

              <div>
                <span className="detail-label">Maximum File Size</span>
                <p className="detail-value">
                  {selectedAssignment.maxFileSizeMb || 50} MB
                </p>
              </div>

              <div>
                <span className="detail-label">Allowed File Types</span>
                <p className="detail-value" style={{ overflowWrap: 'anywhere' }}>
                  {selectedAssignment.allowedFileTypes || 'Not specified'}
                </p>
              </div>

              <div>
                <span className="detail-label">Late Submissions</span>
                <p className="detail-value">
                  {selectedAssignment.allowLateSubmission
                    ? 'Allowed'
                    : 'Not allowed'}
                </p>
              </div>

              <div>
                <span className="detail-label">Status</span>
                <p className="detail-value">
                  {selectedAssignment.isPublished ? 'Published' : 'Draft'}
                </p>
              </div>
            </div>

            <div className="form-actions" style={{ marginTop: '24px' }}>
              <Button
                onClick={() => handleEdit(selectedAssignment)}
                variant="primary"
              >
                Edit
              </Button>

              <Button
                onClick={() => handleDelete(selectedAssignment.id)}
                variant="danger"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Student Details and Grade Modal */}
      {selectedStudent && (
        <div className="modal-overlay">
          <div
            className="form-section grade-modal"
            style={{
              width: 'min(520px, 92vw)',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '24px',
              borderRadius: '12px',
            }}
          >
            <div className="form-header">
              <h2>Student Submission</h2>
              <button
                type="button"
                className="close-btn"
                onClick={handleCloseGradeModal}
                disabled={savingGrade}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div style={{ display: 'grid', gap: '14px', marginTop: '20px' }}>
              <div className="form-group">
                <label>Student Name</label>
                <p>{selectedStudent.studentName || 'Unknown Student'}</p>
              </div>

              <div className="form-group">
                <label>Email</label>
                <p>{selectedStudent.studentEmail || '-'}</p>
              </div>

              <div className="form-group">
                <label>Team</label>
                <p>{selectedStudent.teamCode || '-'}</p>
              </div>

              <div className="form-group">
                <label>Submission Status</label>
                <p>{selectedStudent.submissionStatus || '-'}</p>
              </div>

              <div className="form-group">
                <label>Submitted Date</label>
                <p>
                  {selectedStudent.submittedAt
                    ? new Date(selectedStudent.submittedAt).toLocaleString()
                    : '-'}
                </p>
              </div>

              <div className="form-group">
                <label>Submitted File</label>
                {selectedStudent.fileName ? (
                  selectedStudent.fileSignedUrl ? (
                    <a
                      href={selectedStudent.fileSignedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ overflowWrap: 'anywhere' }}
                    >
                      <span aria-hidden="true">📄 </span>
                      {selectedStudent.fileName}
                    </a>
                  ) : (
                    <p>{selectedStudent.fileName} (File link unavailable)</p>
                  )
                ) : (
                  <p>No file submitted</p>
                )}
              </div>

              <div className="form-group">
                <label>Grade (0–100) *</label>
                <input
                  type="number"
                  name="grade"
                  min="0"
                  max="100"
                  step="0.01"
                  value={gradeData.grade}
                  onChange={handleGradeInputChange}
                  placeholder="Enter grade"
                  disabled={savingGrade}
                />
              </div>

              <div className="form-group">
                <label>Feedback</label>
                <textarea
                  name="feedback"
                  value={gradeData.feedback}
                  onChange={handleGradeInputChange}
                  placeholder="Write feedback for the student..."
                  rows="4"
                  disabled={savingGrade}
                />
              </div>
            </div>

            <div className="form-actions" style={{ marginTop: '24px' }}>
              <Button
                variant="primary"
                onClick={handleSubmitGrade}
                disabled={savingGrade}
              >
                {savingGrade ? 'Saving...' : 'Save Changes'}
              </Button>
              <Button
                variant="secondary"
                onClick={handleCloseGradeModal}
                disabled={savingGrade}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Assignment List */}
      <div className="submissions-list-section">

        <div className="list-header">
          <h2>My Assignments ({submissions.length})</h2>

          {!showCreateForm && (
            <Button
              onClick={() => setShowCreateForm(true)}
              variant="primary"
            >
              + Create New
            </Button>
          )}
        </div>

        {loading ? (
          <div className="loading">Loading assignments...</div>
        ) : submissions.length === 0 ? (
          <div className="empty-state">
            <p>No assignments created yet</p>

            <Button
              onClick={() => setShowCreateForm(true)}
              variant="primary"
            >
              Create Your First Assignment
            </Button>
          </div>
        ) : (
          <div className="submissions-grid">

            {submissions.map((submission) => (
              <div key={submission.id} className="submission-card">

                <div className="card-header">
                  <h3>{submission.title}</h3>

                  <div className="card-badges">
                    {submission.isPublished ? (
                      <span className="badge published">Published</span>
                    ) : (
                      <span className="badge draft">Draft</span>
                    )}

                    <span className="badge">
                      {submission.submissionType}
                    </span>
                  </div>
                </div>

                <div className="card-body">
                  <p className="description">
                    {submission.description}
                  </p>

                  <div className="info-grid">

                    <div className="info-item">
                      <span className="label">Due:</span>
                      <span className="value">
                        {new Date(submission.dueDate).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="info-item">
                      <span className="label">Team:</span>
                      <span className="value">
                        {submission.teamCode || 'All Teams'}
                      </span>
                    </div>

                    <div className="info-item">
                      <span className="label">Submitted:</span>
                      <span className="value">
                        {submission.submittedCount ?? 0}/{submission.totalStudents ?? 0}
                      </span>
                    </div>

                    <div className="info-item">
                      <span className="label">Graded:</span>
                      <span className="value">
                        {submission.gradedCount ?? 0}/{submission.totalStudents ?? 0}
                      </span>
                    </div>

                  </div>
                </div>

                {/* Assignment Action Buttons */}
                <div className="card-actions">

                  {submission.isPublished ? (
                    <>
                      <Button
                        size="small"
                        variant="primary"
                        onClick={() => handleCopySubmissionLink(submission.id)}
                      >
                        Copy Link
                      </Button>

                      <Button
                        size="small"
                        variant="success"
                        onClick={() => fetchStudentSubmissions(submission.id)}
                      >
                        Grade
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="small"
                      variant="primary"
                      onClick={() => handlePublish(submission.id)}
                    >
                      Publish
                    </Button>
                  )}

                  <Button
                    size="small"
                    variant="secondary"
                    onClick={() => handleViewAssignment(submission)}
                  >
                    View Assignment
                  </Button>

                </div>
              </div>
            ))}

          </div>
        )}
      </div>

      {/* Student Submissions List */}
      {selectedSubmission !== null && (
        <div className="student-submissions-section">

          <div className="section-header">
            <h2>Student Submissions</h2>

            <Button
              size="small"
              variant="secondary"
              onClick={() => {
                setSelectedSubmission(null);
                setStudentSubmissions([]);
                setSelectedStudent(null);
              }}
            >
              Close
            </Button>
          </div>

          {loadingStudents ? (
            <div className="loading">
              Loading student submissions...
            </div>
          ) : submittedStudents.length === 0 ? (
            <div className="empty-state">
              <p>No students have submitted this assignment yet.</p>
            </div>
          ) : (
            <>
              <p>
                Showing {submittedStudents.length} student(s) who submitted
                or have already been graded.
              </p>

              <div className="student-submissions-table">
                <table>

                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Email</th>
                      <th>Team</th>
                      <th>Status</th>
                      <th>Submitted</th>
                      <th>Grade</th>
                    </tr>
                  </thead>

                  <tbody>
                    {submittedStudents.map((ss) => (
                      <tr
                        key={ss.id}
                        onClick={() => handleOpenGradeModal(ss)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenGradeModal(ss);
                          }
                        }}
                        tabIndex={0}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>{ss.studentName || 'Unknown Student'}</td>
                        <td>{ss.studentEmail || '-'}</td>
                        <td>{ss.teamCode || '-'}</td>
                        <td>
                          <span
                            className={`status-badge ${(ss.submissionStatus || '').toLowerCase()}`}
                          >
                            {ss.submissionStatus}
                          </span>
                        </td>
                        <td>
                          {ss.submittedAt
                            ? new Date(ss.submittedAt).toLocaleDateString()
                            : '-'}
                        </td>
                        <td>
                          {ss.grade !== null && ss.grade !== undefined ? (
                            <span className="grade">{ss.grade}%</span>
                          ) : (
                            <span className="no-grade">Not graded</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            </>
          )}
        </div>
      )}

    </div>
  );
};

export default Submissions;
