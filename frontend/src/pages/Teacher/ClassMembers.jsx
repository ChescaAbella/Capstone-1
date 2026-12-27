
import { useEffect, useState } from 'react';
import DashboardLayout from '../Dashboard/DashboardLayout';
import { Card, CardBody } from '../../components/Card';
import { Alert } from '../../components/Alert';
import { useAuth } from '../../context/AuthContext';
import './TeacherPages.css';
import { Button } from '../../components/Button';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const ClassMembers = () => {
  const { user } = useAuth();

  const [members, setMembers] = useState([]);

  const [email, setEmail] = useState('');
  const [studentName, setStudentName] = useState('');
  const [teamCode, setTeamCode] = useState('');

  const [showAuthorizeModal, setShowAuthorizeModal] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const getHeaders = () => {
    const token = localStorage.getItem('authToken');

    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-User-Id': String(user.id),
    };
  };

  const fetchMembers = async () => {
    if (!user?.id) return;

    const response = await fetch(
      `${API_BASE_URL}/api/admin/student-imports`,
      {
        headers: getHeaders(),
      }
    );

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(
        `Unable to load students (${response.status}): ${responseText}`
      );
    }

    const data = responseText ? JSON.parse(responseText) : [];
    setMembers(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    const loadMembers = async () => {
      try {
        if (!user?.id) {
          throw new Error(
            'User information is unavailable. Please log in again.'
          );
        }

        await fetchMembers();
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadMembers();
  }, [user?.id]);

  const openAuthorizeModal = () => {
    setError('');
    setSuccess('');
    setShowAuthorizeModal(true);
  };

  const closeAuthorizeModal = () => {
    if (saving) return;

    setShowAuthorizeModal(false);
    setEmail('');
    setStudentName('');
    setTeamCode('');
    setConfirmed(false);
  };

  const handleAuthorize = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (!email.trim() || !teamCode.trim()) {
      setError('Student email and Team Code are required.');
      return;
    }

    if (!confirmed) {
      setError('Please confirm that this student is authorized.');
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `${API_BASE_URL}/api/admin/student-imports/authorize`,
        {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({
            email: email.trim(),
            teamCode: teamCode.trim(),
            studentName: studentName.trim(),
          }),
        }
      );

      const responseText = await response.text();

      if (!response.ok) {
        let message = responseText;

        try {
          const data = JSON.parse(responseText);
          message = data.message || data.error || responseText;
        } catch {}

        throw new Error(
          `Server error ${response.status}: ${message}`
        );
      }

      setEmail('');
      setStudentName('');
      setTeamCode('');
      setConfirmed(false);
      setShowAuthorizeModal(false);

      setSuccess(
        'Student authorized successfully! They can now log in with Google.'
      );

      await fetchMembers();
    } catch (err) {
      setError(err.message || 'Failed to authorize student.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout role="TEACHER">
      <div className="welcome-section">
        <h1>👥 Class Members</h1>
        <p>Authorize students and monitor their registration status.</p>
      </div>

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

      <Card>
        <CardBody>
          <div className="class-members-toolbar">
            <div>
              <h2>Student List</h2>
              <p>Manage students authorized to access DeliverEase.</p>
            </div>

            <Button
            type="button"
            variant="primary"
            onClick={openAuthorizeModal}
            >
              + Authorize Student
              </Button>
          </div>

          <div className="teacher-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Email</th>
                  <th>Team</th>
                  <th>Registration Status</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="4">Loading students...</td>
                  </tr>
                ) : members.length > 0 ? (
                  members.map((member) => (
                    <tr key={member.id}>
                      <td>{member.studentName || 'Not provided'}</td>
                      <td>{member.email}</td>
                      <td>{member.teamCode || 'Unassigned'}</td>
                      <td>
                        <span
                          className={`registration-status ${
                            member.isRegistered
                              ? 'registered'
                              : 'not-registered'
                          }`}
                        >
                          {member.isRegistered
                            ? 'Registered'
                            : 'Not Registered'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4">No imported students found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      {showAuthorizeModal && (
        <div
          className="authorize-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeAuthorizeModal();
            }
          }}
        >
          <div
            className="authorize-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="authorize-modal-title"
          >
            <div className="authorize-modal-header">
              <div>
                <h2 id="authorize-modal-title">
                  Authorize Student
                </h2>
                <p>
                  Add a student who can access DeliverEase using Google Login.
                </p>
              </div>

              <button
                type="button"
                className="authorize-modal-close"
                onClick={closeAuthorizeModal}
                disabled={saving}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleAuthorize}>
              <div className="authorize-modal-body">
                <div className="form-group">
                  <label htmlFor="student-email">
                    Student Google Email <span>*</span>
                  </label>

                  <input
                    id="student-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@gmail.com"
                    required
                    disabled={saving}
                  />
                  <small>
                    Use the same Google email the student will use to log in.
                  </small>
                </div>

                <div className="form-group">
                  <label htmlFor="student-name">
                    Student Name (Optional)
                  </label>

                  <input
                    id="student-name"
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Enter student's full name"
                    disabled={saving}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="student-team">
                    Team Code <span>*</span>
                  </label>

                  <input
                    id="student-team"
                    type="text"
                    value={teamCode}
                    onChange={(e) => setTeamCode(e.target.value)}
                    placeholder="2627-sem1-it411-01"
                    required
                    disabled={saving}
                  />
                  <small>
                    Enter the student's exact team code.
                  </small>
                </div>

                <div className="authorization-confirmation">
                  <label>
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                      disabled={saving}
                    />
                    <span>
                      I confirm that this student is authorized to access
                      DeliverEase.
                    </span>
                  </label>
                </div>

                {error && (
                  <div className="authorize-modal-error">
                    {error}
                  </div>
                )}
              </div>

              <div className="authorize-modal-footer">
                <button
                  type="button"
                  className="authorize-cancel-btn"
                  onClick={closeAuthorizeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <Button
                type="submit"
                variant="primary"
                disabled={saving || !confirmed}
                >
                  {saving ? 'Authorizing...' : 'Confirm Authorization'}
                  </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ClassMembers;
