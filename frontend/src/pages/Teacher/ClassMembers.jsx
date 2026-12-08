
import { useEffect, useState } from 'react';
import DashboardLayout from '../Dashboard/DashboardLayout';
import { Card, CardBody } from '../../components/Card';
import { Alert } from '../../components/Alert';
import { useAuth } from '../../context/AuthContext';
import './TeacherPages.css';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const ClassMembers = () => {
  const { user } = useAuth();

  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState('');
  const [studentName, setStudentName] = useState('');
  const [teamCode, setTeamCode] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const getHeaders = () => {
    const token = localStorage.getItem('authToken');

    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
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

    const data = JSON.parse(responseText);
    setMembers(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    const loadMembers = async () => {
      try {
        if (!user?.id) {
          throw new Error('User information is unavailable. Please log in again.');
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

  const handleAuthorize = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !teamCode.trim()) {
      setError('Student email and Team Code are required.');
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

      setSuccess('Student authorized successfully! They can now log in with Google.');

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
        <Alert type="error" message={error} onClose={() => setError('')} />
      )}

      {success && (
        <Alert type="success" message={success} onClose={() => setSuccess('')} />
      )}

      <Card>
        <CardBody>
          <h2>Authorize Student</h2>

          <form onSubmit={handleAuthorize}>
            <div className="form-group">
              <label>Student Google Email *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@gmail.com"
                required
              />
            </div>

            <div className="form-group">
              <label>Student Name (Optional)</label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Student full name"
              />
            </div>

            <div className="form-group">
              <label>Team Code *</label>
              <input
                type="text"
                value={teamCode}
                onChange={(e) => setTeamCode(e.target.value)}
                placeholder="2627-sem1-it411-01"
                required
              />
            </div>

            <button type="submit" disabled={saving}>
              {saving ? 'Authorizing...' : 'Confirm Authorization'}
            </button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <h2>Student List</h2>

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
                        {member.isRegistered ? 'Registered' : 'Not Registered'}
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
    </DashboardLayout>
  );
};

export default ClassMembers;
