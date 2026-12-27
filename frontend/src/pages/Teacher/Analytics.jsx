
import { useEffect, useState } from 'react';
import DashboardLayout from '../Dashboard/DashboardLayout';
import { Card, CardBody } from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import './TeacherPages.css';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const Analytics = () => {
  const { user, token } = useAuth();

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.id || !token) {
      setLoading(false);
      return;
    }

    fetch(`${API_BASE_URL}/api/submissions/my-submissions`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-User-Id': String(user.id),
        'Cache-Control': 'no-cache',
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load analytics.');
        }

        return response.json();
      })
      .then((data) => {
        setAssignments(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error('Analytics error:', err);
        setError(err.message);
        setAssignments([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user?.id, token]);

  const total = assignments.reduce(
    (sum, item) => sum + Number(item.totalStudents || 0),
    0
  );

  const submitted = assignments.reduce(
    (sum, item) => sum + Number(item.submittedCount || 0),
    0
  );

  const graded = assignments.reduce(
    (sum, item) => sum + Number(item.gradedCount || 0),
    0
  );

  const percentage = total
    ? Math.round((submitted / total) * 100)
    : 0;

  return (
    <DashboardLayout role="TEACHER">
      <div className="welcome-section">
        <h1>📈 Analytics</h1>
        <p>Track assignment completion and grading progress.</p>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="stats-grid">
        <Card>
          <CardBody className="stat-card">
            <div className="stat-value">
              {loading ? '...' : assignments.length}
            </div>
            <div className="stat-label">Assignments</div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="stat-card">
            <div className="stat-value">
              {loading ? '...' : `${submitted}/${total}`}
            </div>
            <div className="stat-label">Submissions</div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="stat-card">
            <div className="stat-value">
              {loading ? '...' : graded}
            </div>
            <div className="stat-label">Graded</div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="stat-card">
            <div className="stat-value">
              {loading ? '...' : `${percentage}%`}
            </div>
            <div className="stat-label">Completion Rate</div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody>
          <h2>Assignment performance</h2>

          <div className="teacher-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Assignment</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Graded</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="4">Loading analytics...</td>
                  </tr>
                ) : assignments.length === 0 ? (
                  <tr>
                    <td colSpan="4">
                      No assignment data available.
                    </td>
                  </tr>
                ) : (
                  assignments.map((item) => (
                    <tr key={item.id}>
                      <td>{item.title}</td>
                      <td>
                        {item.isPublished ? 'Published' : 'Draft'}
                      </td>
                      <td>
                        {item.submittedCount || 0}/
                        {item.totalStudents || 0}
                      </td>
                      <td>
                        {item.gradedCount || 0}/
                        {item.totalStudents || 0}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </DashboardLayout>
  );
};

export default Analytics;
