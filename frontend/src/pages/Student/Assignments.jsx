
import { useState, useEffect } from 'react';
import { Card, CardBody } from '../../components/Card';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../Dashboard/DashboardLayout';
import './Assignments.css';

const Assignments = () => {
  const { user, token } = useAuth();

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');

  // Feedback modal state
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [loadingFeedback, setLoadingFeedback] = useState(false);

  const API_BASE =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

  useEffect(() => {
    if (user?.id) {
      fetchAssignments();
    } else {
      setLoading(false);
    }
  }, [user?.id]);

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'X-User-Id': String(user?.id || ''),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        `${API_BASE}/api/submissions/available`,
        {
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch assignments');
      }

      const data = await response.json();
      setAssignments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load assignments');
      setAssignments([]);
    } finally {
      setLoading(false);
    }
  };

  // Submit or edit submission
  const handleNavigateToSubmit = (assignmentId) => {
    window.location.href = `/student/deliverables/${assignmentId}`;
  };

  // Open feedback modal using the assignment information already fetched
  const handleViewFeedback = async (assignment) => {
    try {
      setError('');
      setLoadingFeedback(true);
      setSelectedFeedback(null);
      setShowFeedbackModal(true);

      const response = await fetch(
        `${API_BASE}/api/submissions/available`,
        {
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error('Unable to load grade and feedback.');
      }

      const data = await response.json();

      const updatedAssignment = Array.isArray(data)
        ? data.find((item) => item.id === assignment.id)
        : null;

      if (!updatedAssignment) {
        throw new Error('Assignment feedback could not be found.');
      }

      setSelectedFeedback(updatedAssignment);
    } catch (err) {
      setError(err.message || 'Failed to load feedback');
      setShowFeedbackModal(false);
    } finally {
      setLoadingFeedback(false);
    }
  };

  // Submission status
  const getSubmissionStatus = (assignment) => {
    const status = assignment.studentSubmissionStatus?.toUpperCase();

    switch (status) {
      case 'SUBMITTED':
        return {
          text: 'SUBMITTED',
          color: '#15803d',
          background: '#dcfce7',
        };

      case 'GRADED':
        return {
          text: 'GRADED',
          color: '#1d4ed8',
          background: '#dbeafe',
        };

      default:
        return {
          text: 'NOT SUBMITTED',
          color: '#b45309',
          background: '#fef3c7',
        };
    }
  };

  const getActionButton = (assignment) => {
    const status = assignment.studentSubmissionStatus?.toUpperCase();

    switch (status) {
      case 'SUBMITTED':
        return 'Edit Submission';

      case 'GRADED':
        return 'View Feedback';

      default:
        return 'Submit';
    }
  };

  // Deadline status
  const getDeadlineStatus = (assignment) => {
    const due = new Date(assignment.dueDate);

    if (Number.isNaN(due.getTime())) {
      return {
        text: 'No deadline available',
        color: '#64748b',
        background: '#f1f5f9',
      };
    }

    const submissionStatus =
      assignment.studentSubmissionStatus?.toUpperCase();

    if (
      ['SUBMITTED', 'GRADED'].includes(submissionStatus) &&
      assignment.studentSubmittedAt
    ) {
      const submittedAt = new Date(assignment.studentSubmittedAt);

      if (!Number.isNaN(submittedAt.getTime())) {
        return submittedAt <= due
          ? {
              text: 'On Time',
              color: '#15803d',
              background: '#dcfce7',
            }
          : {
              text: 'Late',
              color: '#b91c1c',
              background: '#fee2e2',
            };
      }
    }

    const difference = due.getTime() - Date.now();

    if (difference < 0) {
      return {
        text: 'Overdue',
        color: '#b91c1c',
        background: '#fee2e2',
      };
    }

    const daysLeft = Math.ceil(
      difference / (1000 * 60 * 60 * 24)
    );

    if (daysLeft <= 1) {
      return {
        text: daysLeft === 0 ? 'Due Today' : 'Due Tomorrow',
        color: '#2563eb',
        background: '#e8f3ff',
      };
    }

    return {
      text: `${daysLeft} days left`,
      color: '#2563eb',
      background: '#e8f3ff',
    };
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return 'Not specified';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return 'Not specified';

    return date.toLocaleDateString('en-CA');
  };

  const filteredAssignments = assignments.filter((assignment) => {
  const status =
    assignment.studentSubmissionStatus?.toUpperCase() || 'NOT_SUBMITTED';

  const deadlineStatus = getDeadlineStatus(assignment);

  switch (activeFilter) {
    case 'NOT_SUBMITTED':
      return status === 'NOT_SUBMITTED';

    case 'SUBMITTED':
      return status === 'SUBMITTED';

    case 'GRADED':
      return status === 'GRADED';

    case 'OVERDUE':
      return (
        status === 'NOT_SUBMITTED' &&
        deadlineStatus.text === 'Overdue'
      );

    default:
      return true;
  }
});

  return (
    <DashboardLayout role="STUDENT">
      <div className="assignments-container">

        {/* Page Header */}
        <div className="assignments-header">
          <h1>📝 Assignments</h1>
          <p className="subtitle">
            View and submit your assignments
          </p>
        </div>

        <hr
          style={{
            border: 0,
            borderTop: '2px solid #e5e7eb',
            margin: '28px 0',
          }}
        />

       {/* Status Filters */}
<div style={{ marginBottom: '18px' }}>
  <p
    style={{
      marginBottom: '10px',
      fontSize: '13px',
      color: '#374151',
      fontWeight: 600,
    }}
  >
    Filter Assignments:
  </p>

  <div
    style={{
      display: 'flex',
      gap: '8px',
      flexWrap: 'wrap',
    }}
  >
    {[
      { value: 'ALL', label: 'All' },
      { value: 'NOT_SUBMITTED', label: 'Not Submitted' },
      { value: 'SUBMITTED', label: 'Submitted' },
      { value: 'GRADED', label: 'Graded' },
      { value: 'OVERDUE', label: 'Overdue' },
    ].map((filter) => (
      <button
        key={filter.value}
        type="button"
        onClick={() => setActiveFilter(filter.value)}
        style={{
          padding: '8px 15px',
          borderRadius: '6px',
          border:
            activeFilter === filter.value
              ? '1px solid #2563eb'
              : '1px solid #d1d5db',
          background:
            activeFilter === filter.value
              ? '#e8f3ff'
              : '#ffffff',
          color:
            activeFilter === filter.value
              ? '#2563eb'
              : '#374151',
          fontSize: '13px',
          fontWeight: activeFilter === filter.value ? 600 : 400,
          cursor: 'pointer',
        }}
      >
        {filter.label}
      </button>
    ))}
  </div>
</div>

        {/* Loading */}
        {loading && (
          <div className="loading-state">
            <p>Loading assignments...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <Alert
            type="error"
            message={error}
            onClose={() => setError('')}
          />
        )}

        {/* Assignment Cards */}
        {!loading && !error && (
          <>
            {filteredAssignments.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <h2>No Assignments Found</h2>
                <p>
                  There are no assignments available in this category.
                </p>
              </div>
            ) : (
              <div
                className="assignments-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: '20px',
                }}
              >
                {filteredAssignments.map((assignment) => {
                  const submissionStatus =
                    getSubmissionStatus(assignment);

                  const deadlineStatus =
                    getDeadlineStatus(assignment);

                  const status =
                    assignment.studentSubmissionStatus?.toUpperCase();

                  return (
                    <Card
                      key={assignment.id}
                      className="assignment-card"
                    >
                      <CardBody>

                        {/* Title and Submission Badge */}
                        <div
                          className="assignment-header"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '10px',
                          }}
                        >
                          <h3 style={{ margin: 0, flex: 1 }}>
                            {assignment.title}
                          </h3>

                          <span
                            style={{
                              backgroundColor: submissionStatus.background,
                              color: submissionStatus.color,
                              padding: '6px 10px',
                              borderRadius: '20px',
                              fontSize: '10px',
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {submissionStatus.text}
                          </span>
                        </div>

                        {/* Description */}
                        <p
                          className="assignment-description"
                          style={{
                            minHeight: '48px',
                            margin: 0,
                          }}
                        >
                          {assignment.description ||
                            'No description provided.'}
                        </p>

                        <hr
                          style={{
                            border: 0,
                            borderTop: '1px solid #e5e7eb',
                            margin: '18px 0',
                          }}
                        />

                        {/* Deadline */}
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '8px',
                              fontSize: '13px',
                            }}
                          >
                            <span style={{ color: '#64748b' }}>
                              Deadline:
                            </span>

                            <span style={{ color: '#374151' }}>
                              {formatDate(assignment.dueDate)}
                            </span>
                          </div>

                          <div
                            style={{
                              backgroundColor: deadlineStatus.background,
                              color: deadlineStatus.color,
                              borderRadius: '4px',
                              padding: '6px',
                              textAlign: 'center',
                              fontSize: '11px',
                              fontWeight: 600,
                              marginTop: '7px',
                            }}
                          >
                            {deadlineStatus.text}
                          </div>
                        </div>

                        <hr
                          style={{
                            border: 0,
                            borderTop: '1px solid #e5e7eb',
                            margin: '18px 0',
                          }}
                        />

                        {/* Assignment Details */}
                        <div
                          className="assignment-details"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '9px',
                            fontSize: '13px',
                          }}
                        >
                          <div>
                            <strong>Type:</strong>{' '}
                            {assignment.submissionType}
                          </div>

                          <div>
                            <strong>Team Code:</strong>{' '}
                            {assignment.teamCode || 'All Teams'}
                          </div>

                          <div>
                            <strong>Max File Size:</strong>{' '}
                            {assignment.maxFileSizeMb} MB
                          </div>

                          <div>
                            <strong>Allowed File Types:</strong>{' '}
                            {assignment.allowedFileTypes}
                          </div>

                          <div>
                            <strong>Late Submissions:</strong>{' '}
                            {assignment.allowLateSubmission
                              ? 'Allowed'
                              : 'Not Allowed'}
                          </div>
                        </div>

                        {/* Action Button */}
                        <div
                          className="assignment-actions"
                          style={{ marginTop: '20px' }}
                        >
                          <Button
                            variant="primary"
                            onClick={() => {
                              if (status === 'GRADED') {
                                handleViewFeedback(assignment);
                              } else {
                                handleNavigateToSubmit(assignment.id);
                              }
                            }}
                          >
                            {getActionButton(assignment)}
                          </Button>
                        </div>

                      </CardBody>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* View Feedback Modal */}
        {showFeedbackModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.55)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 2000,
              padding: '20px',
            }}
            onClick={() => {
              setShowFeedbackModal(false);
              setSelectedFeedback(null);
            }}
          >
            <div
              style={{
                background: '#ffffff',
                width: 'min(500px, 95vw)',
                maxHeight: '85vh',
                overflowY: 'auto',
                borderRadius: '12px',
                padding: '24px',
                color: '#1f2937',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '20px',
                }}
              >
                <h2 style={{ margin: 0 }}>Assignment Feedback</h2>

                <button
                  type="button"
                  onClick={() => {
                    setShowFeedbackModal(false);
                    setSelectedFeedback(null);
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    fontSize: '26px',
                    cursor: 'pointer',
                  }}
                >
                  ×
                </button>
              </div>

              {loadingFeedback ? (
                <p>Loading feedback...</p>
              ) : selectedFeedback ? (
                <div style={{ display: 'grid', gap: '16px' }}>
                  <div>
                    <strong>Assignment:</strong>
                    <p>{selectedFeedback.title}</p>
                  </div>

                  <div>
                    <strong>Submission Status:</strong>
                    <p>Graded</p>
                  </div>

                  <div>
                    <strong>Grade:</strong>
                    <p
                      style={{
                        fontSize: '28px',
                        fontWeight: 700,
                        color: '#1d4ed8',
                      }}
                    >
                      {selectedFeedback.studentGrade !== null &&
                      selectedFeedback.studentGrade !== undefined
                        ? `${selectedFeedback.studentGrade}%`
                        : 'No grade available'}
                    </p>
                  </div>

                  <div>
                    <strong>Teacher Feedback:</strong>
                    <div
                      style={{
                        marginTop: '8px',
                        padding: '14px',
                        background: '#f3f4f6',
                        borderRadius: '8px',
                        whiteSpace: 'pre-wrap',
                        lineHeight: 1.6,
                      }}
                    >
                      {selectedFeedback.studentFeedback ||
                        'No feedback provided by the teacher.'}
                    </div>
                  </div>
                </div>
              ) : (
                <p>No feedback is available.</p>
              )}

              <div style={{ marginTop: '24px', textAlign: 'right' }}>
                <Button
                  variant="primary"
                  onClick={() => {
                    setShowFeedbackModal(false);
                    setSelectedFeedback(null);
                  }}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

export default Assignments;
