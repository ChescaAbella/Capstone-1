
import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from './DashboardLayout';
import { Card, CardBody } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { useAuth } from '../../context/AuthContext';
import Submissions from '../Teacher/Submissions';
import './Dashboard.css';
import '../Teacher/TeacherPages.css';//update

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const getArray = (data, possibleKeys = []) => {
  if (Array.isArray(data)) return data;

  for (const key of possibleKeys) {
    if (Array.isArray(data?.[key])) {
      return data[key];
    }
  }

  return [];
};

const formatDate = (date) => {
  if (!date) return '—';

  const parsedDate = new Date(date);

  return Number.isNaN(parsedDate.getTime())
    ? '—'
    : parsedDate.toLocaleDateString();
};

const TeacherDashboard = () => {
  const { user, token } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');

  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [importedStudents, setImportedStudents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchData = async () => {
      setLoading(true);
      setError('');

      const headers = {
        'X-User-Id': String(user.id),
      };

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const fetchEndpoint = async (endpoint) => {
        const response = await fetch(`${API_BASE}${endpoint}`, {
          method: 'GET',
          headers,
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Failed to load ${endpoint}`);
        }

        return response.json();
      };

      try {
        const results = await Promise.allSettled([
          fetchEndpoint('/api/submissions/my-submissions'),
          fetchEndpoint('/api/users/class-members'),
          fetchEndpoint('/api/admin/student-imports'),
        ]);

        if (controller.signal.aborted) return;

        const [assignmentResult, studentResult, importResult] = results;

        if (assignmentResult.status === 'fulfilled') {
          setAssignments(
            getArray(assignmentResult.value, ['assignments', 'data'])
          );
        } else {
          setAssignments([]);
        }

        if (studentResult.status === 'fulfilled') {
          const studentData = getArray(studentResult.value, [
            'students',
            'users',
            'data',
          ]);

          setStudents(
            studentData.filter(
              (item) => item.role?.toUpperCase() === 'STUDENT'
            )
          );
        } else {
          setStudents([]);
        }

        if (importResult.status === 'fulfilled') {
          const importData = importResult.value;

          setImportedStudents(
            Array.isArray(importData) ? importData : []
          );
        } else {
          setImportedStudents([]);
        }

        if (
          results.every((result) => result.status === 'rejected')
        ) {
          setError(
            'Unable to load dashboard information. Please check your connection and try again.'
          );
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Unable to load dashboard information.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => controller.abort();
  }, [user?.id, token]);

  // Dashboard statistics
  const metrics = useMemo(() => {
    const total = assignments.reduce(
      (sum, item) => sum + Number(item.totalStudents || 0),
      0
    );

    const submitted = assignments.reduce(
      (sum, item) => sum + Number(item.submittedCount || 0),
      0
    );

    const now = new Date();

    const active = assignments.filter((item) => {
      if (!item.isPublished) return false;
      if (!item.dueDate) return true;

      return new Date(item.dueDate) >= now;
    }).length;

    return {
      active,
      submitted,
      total,
      completion: total
        ? `${Math.round((submitted / total) * 100)}%`
        : '0%',
    };
  }, [assignments]);

  const registeredEmails = useMemo(() => {
  return new Set(
    students
      .map((student) => student.email?.trim().toLowerCase())
      .filter(Boolean)
  );
}, [students]);

  // Group imported students by batch ID
  const importHistory = useMemo(() => {
    const batches = new Map();

    importedStudents.forEach((student) => {
      const batchId = student.importBatchId || `individual-${student.id}`;

      if (!batches.has(batchId)) {
        batches.set(batchId, {
          batchId,
          studentCount: 0,
          registeredCount: 0,
          createdAt: student.createdAt,
        });
      }

      const batch = batches.get(batchId);

      batch.studentCount += 1;

      if (student.isRegistered) {
        batch.registeredCount += 1;
      }

      if (
        student.createdAt &&
        (!batch.createdAt ||
          new Date(student.createdAt) < new Date(batch.createdAt))
      ) {
        batch.createdAt = student.createdAt;
      }
    });

    return Array.from(batches.values()).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }, [importedStudents]);

  return (
    <DashboardLayout role="TEACHER">
      <div className="dashboard-tabs">
        <button
          className={`tab-button ${
            activeTab === 'overview' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview
        </button>

        <button
          className={`tab-button ${
            activeTab === 'submissions' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('submissions')}
        >
          📋 Assignments & Submissions
        </button>
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="welcome-section">
            <h1>
              Welcome, {user?.name?.split(' ')[0] || 'Teacher'}! 👋
            </h1>
            <p>
              Manage your assignments and track student progress.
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
                  {loading ? '...' : metrics.active}
                </div>
                <div className="stat-label">
                  Active Assignments
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="stat-card">
                <div className="stat-value">
                  {loading
                    ? '...'
                    : `${metrics.submitted}/${metrics.total}`}
                </div>
                <div className="stat-label">
                  Total Submissions
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="stat-card">
                <div className="stat-value">
                  {loading ? '...' : students.length}
                </div>
                <div className="stat-label">
                  Class Members
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="stat-card">
                <div className="stat-value">
                  {loading ? '...' : metrics.completion}
                </div>
                <div className="stat-label">
                  Completion Rate
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Assignment Progress */}
          <div className="dashboard-section">
            <h2>📋 Assignment Progress</h2>

            <div className="table-container">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Assignment</th>
                    <th>Team</th>
                    <th>Due Date</th>
                    <th>Submitted</th>
                    <th>Progress</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {!loading && assignments.length === 0 && (
                    <tr>
                      <td colSpan="6">
                        No assignments available yet.
                      </td>
                    </tr>
                  )}

                  {assignments.map((assignment) => {
                    const submitted = Number(
                      assignment.submittedCount || 0
                    );

                    const total = Number(
                      assignment.totalStudents || 0
                    );

                    const progress = total
                      ? Math.round((submitted / total) * 100)
                      : 0;

                    return (
                      <tr key={assignment.id}>
                        <td className="title-cell">
                          {assignment.title}
                        </td>

                        <td>
                          {assignment.teamCode || 'All Teams'}
                        </td>

                        <td>
                          {formatDate(assignment.dueDate)}
                        </td>

                        <td className="submissions-cell">
                          {submitted}/{total}
                        </td>

                        <td>
                          {progress}%
                        </td>

                        <td>
                          <span
                          className={`assignment-status ${
                            submitted >= total && total > 0 && assignment.isPublished
                            ? 'completed'
                            : submitted > 0 && submitted < total && assignment.isPublished
          ? 'pending'
          : 'default'
    }`}
  >
    {!assignment.isPublished
      ? 'Draft'
      : submitted === 0
        ? 'Not Started'
        : submitted >= total
          ? 'Completed'
          : 'Pending'}
  </span>
</td>
                        
                      </tr>
                    );
                  })}

                  {loading && (
                    <tr>
                      <td colSpan="6">
                        Loading assignments...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Student Records */}
          <div className="dashboard-section">
            <h2>👥 Student Records</h2>
            <p>
              Students imported and authorized by you.
            </p>

            <div className="table-container">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Student ID</th>
                    <th>Email</th>
                    <th>Team</th>
                    <th>Registration</th>
                    <th>Import Date</th>
                  </tr>
                </thead>

                <tbody>
                  {!loading && importedStudents.length === 0 && (
                    <tr>
                      <td colSpan="6">
                        No imported student records found.
                      </td>
                    </tr>
                  )}

                  {importedStudents.map((student) => (
                    <tr key={student.id}>
                      <td>
                        {student.studentName || '—'}
                      </td>

                      <td>
                        {student.studentId || '—'}
                      </td>

                      <td>
                        {student.email}
                      </td>

                      <td>
                        {student.teamCode || '—'}
                      </td>

                      <td>
                        <span
  className={`registration-status ${
    student.isRegistered
      ? 'registered'
      : 'not-registered'
  }`}
>
  {student.isRegistered
    ? 'Registered'
    : 'Not Registered'}
</span>
                      </td>

                      <td>
                        {formatDate(student.createdAt)}
                      </td>
                    </tr>
                  ))}

                  {loading && (
                    <tr>
                      <td colSpan="6">
                        Loading student records...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          
        </>
      )}

      {activeTab === 'submissions' && <Submissions />}
    </DashboardLayout>
  );
};

export default TeacherDashboard;
