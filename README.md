
# DeliverEase - Intelligent Deliverable Submission & Tracking System

A web-based Deliverable Submission and Tracking System enhanced with AI-powered insights. DeliverEase streamlines submission management, validates documents, provides smart reminders, and helps predict risks of late delivery—reducing manual work, improving accountability, and making deliverable tracking more efficient.

---

## Features

### Student
- Sign in using an authorized institutional Google account.
- View assigned deliverables and submission requirements.
- Submit individual or team deliverables.
- Track submission status and deadlines.
- View submission history and grades.
- Manage profile information and profile photo.

### Teacher
- Sign in using an authorized teacher Google account.
- Create, edit, publish, and manage deliverables.
- Manage students and class members.
- Monitor student submissions.
- Review submissions and provide grades and feedback.
- View submission analytics.
- Manage teacher notification settings.

### Administrator
- Sign in using administrator email and password.
- Manage student and teacher accounts.
- Create and manage authorized user accounts.
- Activate and deactivate accounts.
- Monitor system users and administration activities.

---

## Tech Stack

| Component       | Technology |
|-----------------|------------|
| Frontend        | React.js 19, Vite 7 |
| Backend         | Java 25, Spring Boot 4.0.0 |
| Database        | Supabase PostgreSQL |
| Storage         | Supabase Storage |
| Authentication  | Google Sign-In, JWT |
| Security        | Spring Security |
| ORM             | Hibernate/JPA |
| Deployment      | Vercel, Render |
| Version Control | Git and GitHub |

---

## Prerequisites

Before running the project, install:

- Java 25 or higher
- Maven 3.9+
- Node.js 18 or higher
- Git
- Supabase account

Verify your installations:

```bash
java --version
mvn --version
node --version
git --version
```

---

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/ChescaAbella/capstone-1.git
cd capstone-1
```

### 2. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Configure the required application properties and environment variables using the project's configuration files.

Required configuration includes:

- Supabase database connection
- Supabase database credentials
- Supabase Storage configuration
- Google authentication credentials
- JWT configuration

Do not share or commit actual credentials.

### 3. Run the Backend

From the backend directory:

```bash
mvn clean install -DskipTests
mvn spring-boot:run
```

The backend normally runs at:

`http://localhost:8080`

### 4. Configure the Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Configure the frontend environment variables in `frontend/.env.local`:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

Use the actual Google OAuth Client ID configured for the project.

### 5. Run the Frontend

```bash
npm run dev
```

The frontend normally runs at:

`http://localhost:5173`

Open the local URL in your browser to access DeliverEase.

---

## Authentication and User Access

DeliverEase implements role-based authentication and access control.

| Role | Authentication | Account Access |
|---------|---|---|
| Student | Google Sign-In | Must be authorized by the teacher or administrator. |
| Teacher | Google Sign-In | Teacher accounts are created or authorized by the
administrator. |
| Admin | Email and Password | Administrator credentials are required. |

**Important:**
- Students cannot register their own accounts.
- Teachers cannot register their own accounts.
- Only authorized accounts can access their respective dashboards.
- Each user is redirected to the dashboard corresponding to their role.

---

## File Upload Requirements

### Deliverable Submissions

- Maximum file size is determined by the deliverable's configured limit.
- The default configured maximum is 50 MB.
- Supported file formats depend on the deliverable's allowed file extensions.

### Profile Photos

- Supported formats: JPEG, PNG, and WebP.
- Maximum file size: 5 MB.

---

## Project Structure

```text
capstone-1/
│
├── backend/
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       └── resources/
│   └── pom.xml
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── assets/
│   ├── package.json
│   └── vite.config.js
│
├── README.md
└── .gitignore
```

*This is a simplified overview of the project structure.*

---

## Testing the Full System

1. Start the Spring Boot backend.
2. Start the React frontend.
3. Open `http://localhost:5173`.
4. Sign in using an authorized account.
5. Verify that the correct role-based dashboard appears.
6. Test the corresponding features for Student, Teacher, or Admin.

---

## Deployment

DeliverEase uses the following deployment services:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Supabase PostgreSQL |
| File Storage | Supabase Storage |

Production URLs:

- Frontend: https://deliverease-two.vercel.app
- Backend: https://capstone-1-backend-sn1h.onrender.com

---

## Security Notes

Never commit the following:

- Actual database passwords.
- Google OAuth client secrets.
- JWT secrets.
- Private environment configuration files.
- Other sensitive credentials.

Use environment variables and ensure sensitive configuration files are excluded through `.gitignore`.

---

## Development Commands

### Backend

```bash
cd backend

mvn clean install
mvn spring-boot:run
mvn test
```

### Frontend

```bash
cd frontend

npm install
npm run dev
npm run build
npm run preview
```

---

## Project Scope

DeliverEase focuses on deliverable submission, tracking, validation, user management, and monitoring.

The following are outside the current project scope:

- Full Learning Management System (LMS).
- Video conferencing.
- Fully automated grading.
- Unverified third-party integrations.

---

## Project Documentation

The project documentation includes:

- Software Project Management Plan (SPMP)
- Software Test Documentation (STD)
- Requirements Traceability Matrix (RTM)
- SMART Goal Matrix

---

## License

This project is developed as an educational capstone project.

---

## Team Members

| Name | Role | CIT-U Email | GitHub |
|---|---|---|---|
|Abella, Franchesca Louise R.| Frontend Developer | franchescalouise.abella@cit.edu | @chescaabella|
| Alcarez, Johannah Rhey S. | Frontend Developer | johannahrhey.alcarez@cit.edu | @lovenahnah
| Gilbuena, Chelter Matthew T. | Backend Developer | cheltermatthew.gilbuena@cit.edu |	@cm6322 |
| Tabar, Abigal Ella C. | Backend Developer | abigailella.tabar@cit.edu |@abigailtabar|
| Cagigas, Ma. Angelica C. | Backend Developer | maangelica.cagigas@cit.edu | 
---

## Support

For issues, feature requests, or questions:

- Open an issue in the GitHub repository.
- Contact the development team.

---

## Acknowledgments

- **IT Department Faculty** - For guidance and support.
- **Supabase** - For database and storage services.
- **Google Cloud Platform** - For authentication services.
- **Spring Framework** - For backend development.

---

**DeliverEase - Making Deliverable Tracking Easy.**

*Built with React, Vite, and Spring Boot.*
