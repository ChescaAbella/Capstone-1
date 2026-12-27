import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card, CardBody } from '../components/Card';
import './Auth.css';

export const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: '📝',
      title: 'Assignment Management',
      description: 'Teachers can create, publish, and manage academic deliverables.',
    },
    {
      icon: '📊',
      title: 'Submission Tracking',
      description: 'Monitor assignment deadlines, submission status, and student progress.',
    },
    {
      icon: '📤',
      title: 'Secure File Submission',
      description: 'Upload academic documents with file validation and secure storage.',
    },
    {
      icon: '💬',
      title: 'Teacher Feedback and Grading',
      description: 'Students can review grades and feedback provided by their teachers.',
    },
    {
      icon: '👥',
      title: 'Class Member Management',
      description: 'Teachers can manage authorized students and monitor class participation.',
    },
    {
      icon: '📈',
      title: 'Submission Analytics',
      description: 'View submission statistics and monitor academic deliverable progress.',
    },
  ];

  return (
    <div className="landing-page">
      {/* Header */}
      <header className="landing-header">
        <div className="landing-container">
          <div className="header-brand">
            <span className="brand-icon">📦</span>
            <h1>DeliverEase</h1>
          </div>

          <div className="header-buttons">
            <Button
              variant="primary"
              onClick={() => navigate('/login')}
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="landing-container">
          <div className="hero-content">
            <h2>Intelligent Submission Tracking System</h2>

            <p>
              Simplify academic deliverable management with organized
              assignments, secure file submissions, submission tracking,
              and teacher feedback. DeliverEase helps students and teachers
              manage academic requirements more efficiently.
            </p>

            <div className="hero-buttons">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/login')}
              >
                Get Started
              </Button>

              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/login')}
              >
                Learn More
              </Button>
            </div>
          </div>

          <div className="hero-image">
            <div className="hero-placeholder">
              <span>📦</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="landing-container">
          <h2>DeliverEase Features</h2>

          <div className="features-grid">
            {features.map((feature, index) => (
              <Card key={index} className="feature-card">
                <CardBody>
                  <div className="feature-icon">{feature.icon}</div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* For Everyone Section */}
      <section className="for-everyone-section">
        <div className="landing-container">
          <h2>Built for Students, Teachers, and Administrators</h2>

          <div className="roles-grid">
            <Card className="role-card">
              <CardBody>
                <h3>🎓 Students</h3>
                <p>
                  Manage academic deliverables and keep track of your
                  submission progress.
                </p>
                <ul>
                  <li>View available assignments</li>
                  <li>Submit academic deliverables</li>
                  <li>Track submission history</li>
                  <li>Review grades and feedback</li>
                </ul>
              </CardBody>
            </Card>

            <Card className="role-card">
              <CardBody>
                <h3>👩‍🏫 Teachers</h3>
                <p>
                  Manage assignments and monitor student submissions
                  in one place.
                </p>
                <ul>
                  <li>Create and manage deliverables</li>
                  <li>Monitor student submissions</li>
                  <li>Provide grades and feedback</li>
                  <li>Manage class members</li>
                </ul>
              </CardBody>
            </Card>

            <Card className="role-card">
              <CardBody>
                <h3>⚙️ Administrators</h3>
                <p>
                  Manage user accounts and monitor system activities.
                </p>
                <ul>
                  <li>Manage system users</li>
                  <li>Monitor system activity</li>
                  <li>View administrative information</li>
                </ul>
              </CardBody>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="landing-container">
          <h2>Ready to Simplify Deliverable Management?</h2>

          <p>
            Manage academic assignments and submissions more efficiently
            with DeliverEase.
          </p>

          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate('/login')}
          >
            Sign In to DeliverEase
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container">
          <p>
            &copy; 2026 DeliverEase. Intelligent Deliverable Tracking System.
            All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};