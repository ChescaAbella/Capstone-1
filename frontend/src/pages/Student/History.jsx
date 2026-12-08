
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../Dashboard/DashboardLayout';
import './History.css';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const HistoryPage = () => {
  const { user, token } = useAuth();

  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        setLoading(true);
        setError('');

        if (!user?.id) {
          throw new Error('User information is unavailable. Please log in again.');
        }

        const response = await fetch(
          `${API_BASE}/api/submissions/available`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'X-User-Id': String(user.id),
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
          }
        );

        if (!response.ok) {
          const message = await response.text();
          throw new Error(message || 'Failed to load submission history');
        }

        const data = await response.json();

        // Only show assignments that the student has submitted.
        // This includes SUBMITTED and GRADED assignments.
        const studentHistory = (Array.isArray(data) ? data : [])
          .filter((submission) =>
            ['SUBMITTED', 'GRADED'].includes(
              submission.studentSubmissionStatus
            )
          )
          .sort((a, b) => {
            return new Date(b.studentSubmittedAt || 0) -
                   new Date(a.studentSubmittedAt || 0);
          });

        setSubmissions(studentHistory);

      } catch (err) {
        console.error('Error fetching submission history:', err);
        setError(err.message || 'Failed to load submission history');
      } finally {
        setLoading(false);
      }
    };

    fetchSubmissions();
  }, [user?.id, token]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'GRADED':
        return '#28a745';
      case 'SUBMITTED':
        return '#ffc107';
      default:
        return '#6c757d';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'GRADED':
        return 'Graded';
      case 'SUBMITTED':
        return 'Under Review';
      default:
        return status || 'Unknown';
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Not available';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Not available';
    }

    return parsedDate.toLocaleDateString();
  };

  const formatDateTime = (date) => {
    if (!date) return 'Not available';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Not available';
    }

    return parsedDate.toLocaleString();
  };

  const filteredSubmissions =
    filterStatus === 'all'
      ? submissions
      : submissions.filter(
          (submission) =>
            submission.studentSubmissionStatus === filterStatus
        );

  return (
    <DashboardLayout>
      <div className="history-page">

        <div className="history-header">
          <h1>Submission History</h1>
          <p>View your submitted assignments, grades, and teacher feedback</p>
        </div>

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        <div className="history-controls">
          <div className="filter-group">
            <label htmlFor="status-filter">
              Filter by Status:
            </label>

            <select
              id="status-filter"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Submissions</option>
              <option value="GRADED">Graded</option>
              <option value="SUBMITTED">Under Review</option>
            </select>
          </div>

          <div className="result-count">
            {filteredSubmissions.length} submission
            {filteredSubmissions.length !== 1 ? 's' : ''}
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading submission history...</p>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <h3>No submissions found</h3>
            <p>
              Your submitted assignments will appear here.
            </p>
          </div>
        ) : (
          <div className="submissions-container">

            {filteredSubmissions.map((submission) => {
              const status = submission.studentSubmissionStatus;
              const isGraded = status === 'GRADED';

              return (
                <div
                  key={submission.id}
                  className="submission-card"
                >

                  <div className="submission-header">
                    <div className="submission-title-group">
                      <h3 className="submission-title">
                        {submission.title}
                      </h3>

                      {submission.submissionType && (
                        <span className="course-code">
                          {submission.submissionType}
                        </span>
                      )}
                    </div>

                    <span
                      className="status-badge"
                      style={{
                        backgroundColor: getStatusColor(status)
                      }}
                    >
                      {getStatusLabel(status)}
                    </span>
                  </div>

                  <div className="submission-meta">

                    <div className="meta-item">
                      <span className="meta-label">
                        Submitted
                      </span>
                      <span className="meta-value">
                        {formatDateTime(submission.studentSubmittedAt)}
                      </span>
                    </div>

                    <div className="meta-item">
                      <span className="meta-label">
                        Due Date
                      </span>
                      <span className="meta-value">
                        {formatDate(submission.dueDate)}
                      </span>
                    </div>

                    <div className="meta-item">
                      <span className="meta-label">
                        File
                      </span>
                      <span className="meta-value">
                        {submission.studentFileName || 'No file information'}
                      </span>
                    </div>

                  </div>

                  <div className="submission-content">

                    {isGraded && (
                      <>
                        <div className="grade-section">
                          <div className="grade-box">
                            <span className="grade-label">
                              Grade
                            </span>

                            <span className="grade-value">
                              {submission.studentGrade !== null &&
                               submission.studentGrade !== undefined
                                ? `${submission.studentGrade}/100`
                                : 'Not available'}
                            </span>
                          </div>
                        </div>

                        <div className="feedback-section">
                          <h4 className="feedback-label">
                            Teacher Feedback
                          </h4>

                          <p className="feedback-text">
                            {submission.studentFeedback ||
                              'No feedback provided by the teacher.'}
                          </p>
                        </div>
                      </>
                    )}

                    {!isGraded && (
                      <div className="feedback-section">
                        <h4 className="feedback-label">
                          Status Update
                        </h4>

                        <p className="feedback-text">
                          Your assignment has been submitted and is
                          waiting for your teacher to review it.
                        </p>
                      </div>
                    )}

                  </div>

                </div>
              );
            })}

          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

export default HistoryPage;
