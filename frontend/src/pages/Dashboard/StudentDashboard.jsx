
import { useState, useEffect, useMemo } from 'react';
import DashboardLayout from './DashboardLayout';
import { Card, CardBody } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { Textarea } from '../../components/Input';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const formatDate = (date) => {
  if (!date) return '—';

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? '—'
    : parsed.toLocaleDateString();
};

const getDaysLeft = (date) => {
  const due = new Date(date);
  const today = new Date();

  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return Math.ceil((due - today) / (1000 * 60 * 60 * 24));
};

const getStatus = (assignment) => {
  const status = assignment.studentSubmissionStatus?.toUpperCase();

  if (status === 'GRADED') return 'Graded';
  if (status === 'SUBMITTED') return 'Submitted';

  return 'Not Submitted';
};

const getStatusVariant = (status) => {
  if (status === 'Graded') return 'success';
  if (status === 'Submitted') return 'info';

  return 'warning';
};

const StudentDashboard = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [showAssistant, setShowAssistant] = useState(false);
  const [assistantMessage, setAssistantMessage] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.id) {
      setAssignmentsLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchAssignments = async () => {
      try {
        setAssignmentsLoading(true);
        setError('');

        const headers = {
          'X-User-Id': String(user.id),
        };

        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(
          `${API_BASE}/api/submissions/available`,
          {
            method: 'GET',
            headers,
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error('Failed to fetch assignments.');
        }

        const data = await response.json();

        setAssignments(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Failed to fetch assignments:', err);
          setError('Unable to load your assignments. Please try again.');
          setAssignments([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setAssignmentsLoading(false);
        }
      }
    };

    fetchAssignments();

    return () => controller.abort();
  }, [user?.id, token]);

  // Calculate actual student progress
  const metrics = useMemo(() => {
    const total = assignments.length;

    const submitted = assignments.filter((item) =>
      ['SUBMITTED', 'GRADED'].includes(
        item.studentSubmissionStatus?.toUpperCase()
      )
    ).length;

    const graded = assignments.filter(
      (item) =>
        item.studentSubmissionStatus?.toUpperCase() === 'GRADED'
    ).length;

    const pending = assignments.filter(
      (item) =>
        !['SUBMITTED', 'GRADED'].includes(
          item.studentSubmissionStatus?.toUpperCase()
        )
    ).length;

    const completion = total
      ? Math.round((submitted / total) * 100)
      : 0;

    return {
      total,
      submitted,
      graded,
      pending,
      completion,
    };
  }, [assignments]);

  // Upcoming deadlines
  const upcomingDeadlines = useMemo(() => {
    return assignments
      .filter((item) => {
        if (!item.dueDate) return false;

        const daysLeft = getDaysLeft(item.dueDate);

        return (
          daysLeft >= 0 &&
          !['SUBMITTED', 'GRADED'].includes(
            item.studentSubmissionStatus?.toUpperCase()
          )
        );
      })
      .sort(
        (a, b) =>
          new Date(a.dueDate) - new Date(b.dueDate)
      )
      .slice(0, 5);
  }, [assignments]);

  // Recently submitted assignments
  const recentSubmissions = useMemo(() => {
    return assignments
      .filter((item) =>
        ['SUBMITTED', 'GRADED'].includes(
          item.studentSubmissionStatus?.toUpperCase()
        )
      )
      .sort(
        (a, b) =>
          new Date(b.studentSubmittedAt || 0) -
          new Date(a.studentSubmittedAt || 0)
      )
      .slice(0, 5);
  }, [assignments]);

  return (
    <DashboardLayout role="STUDENT">
      <div className="welcome-section">
        <h1>
          Welcome, {user?.name?.split(' ')[0] || 'Student'}! 👋
        </h1>
        <p>
          Here's your assignment progress and upcoming deadlines.
        </p>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Dashboard Statistics */}
      <div className="stats-grid">
        <Card>
          <CardBody className="stat-card">
            <div className="stat-value">
              {assignmentsLoading ? '...' : metrics.total}
            </div>
            <div className="stat-label">
              Total Assignments
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="stat-card">
            <div className="stat-value">
              {assignmentsLoading ? '...' : metrics.submitted}
            </div>
            <div className="stat-label">
              Submitted
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="stat-card">
            <div className="stat-value">
              {assignmentsLoading ? '...' : metrics.pending}
            </div>
            <div className="stat-label">
              Pending
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="stat-card">
            <div className="stat-value">
              {assignmentsLoading ? '...' : `${metrics.completion}%`}
            </div>
            <div className="stat-label">
              Completion Rate
            </div>
          </CardBody>
        </Card>
      </div>

      {/* AI Assistant */}
      <Card className="ai-assistant-card">
        <CardBody>
          <div className="ai-header">
            <h3>🤖 AI Deadline Assistant</h3>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowAssistant(true)}
            >
              Chat with AI
            </Button>
          </div>
          <p>
            Get assistance with deadline management and submission planning.
          </p>
        </CardBody>
      </Card>

      {/* Active Assignments */}
      <div className="dashboard-section">
        <div className="section-header">
          <h2>📝 Active Assignments</h2>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/student/assignments')}
          >
            View All
          </Button>
        </div>

        {assignmentsLoading ? (
          <div className="loading-state">
            Loading assignments...
          </div>
        ) : assignments.length === 0 ? (
          <div className="empty-state-small">
            <p>No assignments available at the moment.</p>
          </div>
        ) : (
          <div className="assignments-preview">
            {assignments
              .filter((item) => {
                const status = item.studentSubmissionStatus?.toUpperCase();
                return status !== 'GRADED';
              })
              .slice(0, 3)
              .map((assignment) => {
                const status = getStatus(assignment);

                return (
                  <Card
                    key={assignment.id}
                    className="assignment-preview-card"
                  >
                    <CardBody>
                      <div className="assignment-preview-header">
                        <h4>{assignment.title}</h4>
                        <Badge
                          text={status}
                          variant={getStatusVariant(status)}
                        />
                      </div>

                      <p className="assignment-preview-desc">
                        {assignment.description}
                      </p>

                      <p>
                        <strong>Due:</strong>{' '}
                        {formatDate(assignment.dueDate)}
                      </p>

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          navigate(
                            `/student/deliverables/${assignment.id}`
                          )
                        }
                      >
                        {status === 'Submitted'
                          ? 'View Submission'
                          : 'View & Submit'}
                      </Button>
                    </CardBody>
                  </Card>
                );
              })}
          </div>
        )}
      </div>

      {/* Upcoming Deadlines */}
      <div className="dashboard-section">
        <h2>⏰ Upcoming Deadlines</h2>

        <div className="table-container">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Assignment</th>
                <th>Due Date</th>
                <th>Days Left</th>
                <th>Priority</th>
              </tr>
            </thead>

            <tbody>
              {!assignmentsLoading && upcomingDeadlines.length === 0 && (
                <tr>
                  <td colSpan="4">
                    No upcoming deadlines.
                  </td>
                </tr>
              )}

              {upcomingDeadlines.map((item) => {
                const daysLeft = getDaysLeft(item.dueDate);

                const priority =
                  daysLeft <= 1
                    ? 'Critical'
                    : daysLeft <= 3
                      ? 'High'
                      : 'Normal';

                return (
                  <tr key={item.id}>
                    <td className="title-cell">
                      {item.title}
                    </td>

                    <td>
                      {formatDate(item.dueDate)}
                    </td>

                    <td>
                      {daysLeft === 0
                        ? 'Today'
                        : daysLeft === 1
                          ? '1 day'
                          : `${daysLeft} days`}
                    </td>

                    <td>
                      <Badge
                        text={priority}
                        variant={
                          priority === 'Critical'
                            ? 'danger'
                            : priority === 'High'
                              ? 'warning'
                              : 'info'
                        }
                      />
                    </td>
                  </tr>
                );
              })}

              {assignmentsLoading && (
                <tr>
                  <td colSpan="4">
                    Loading deadlines...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Submissions */}
      <div className="dashboard-section">
        <h2>📤 Recent Submissions</h2>

        <div className="table-container">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Assignment</th>
                <th>Uploaded File</th>
                <th>Submitted Date</th>
                <th>Status</th>
                <th>Grade</th>
              </tr>
            </thead>

            <tbody>
              {!assignmentsLoading && recentSubmissions.length === 0 && (
                <tr>
                  <td colSpan="5">
                    You haven't submitted any assignments yet.
                  </td>
                </tr>
              )}

              {recentSubmissions.map((item) => {
                const status = getStatus(item);

                return (
                  <tr key={item.id}>
                    <td className="title-cell">
                      {item.title}
                    </td>

                    <td>
                      {item.studentFileName || '—'}
                    </td>

                    <td>
                      {formatDate(item.studentSubmittedAt)}
                    </td>

                    <td>
                      <Badge
                        text={status}
                        variant={getStatusVariant(status)}
                      />
                    </td>

                    <td>
                      {item.studentGrade ?? 'Not graded'}
                    </td>
                  </tr>
                );
              })}

              {assignmentsLoading && (
                <tr>
                  <td colSpan="5">
                    Loading submissions...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grades and Feedback */}
      <div className="dashboard-section">
        <h2>📊 Grades & Teacher Feedback</h2>

        <div className="table-container">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Assignment</th>
                <th>Grade</th>
                <th>Feedback</th>
              </tr>
            </thead>

            <tbody>
              {assignments
                .filter(
                  (item) =>
                    item.studentSubmissionStatus?.toUpperCase() === 'GRADED'
                )
                .map((item) => (
                  <tr key={item.id}>
                    <td className="title-cell">
                      {item.title}
                    </td>

                    <td>
                      {item.studentGrade ?? '—'}
                    </td>

                    <td>
                      {item.studentFeedback || 'No feedback provided.'}
                    </td>
                  </tr>
                ))}

              {!assignmentsLoading &&
                metrics.graded === 0 && (
                  <tr>
                    <td colSpan="3">
                      No graded assignments yet.
                    </td>
                  </tr>
                )}

              {assignmentsLoading && (
                <tr>
                  <td colSpan="3">
                    Loading grades...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Assistant Modal */}
      <Modal
        isOpen={showAssistant}
        title="AI Deadline Assistant"
        onClose={() => setShowAssistant(false)}
        size="lg"
      >
        <div className="assistant-chat">
          <div className="chat-messages">
            <div className="message ai-message">
              <p>
                Hello! I can help you plan your assignment deadlines
                and organize your submissions. How can I help you?
              </p>
            </div>
          </div>

          <div className="chat-input-area">
            <Textarea
              value={assistantMessage}
              onChange={(e) => setAssistantMessage(e.target.value)}
              placeholder="Ask me about your assignments..."
              fullWidth
            />

            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                setAssistantMessage('');
              }}
            >
              Send Message
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default StudentDashboard;
