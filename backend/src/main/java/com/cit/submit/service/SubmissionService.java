package com.cit.submit.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.cit.submit.dto.CreateSubmissionRequest;
import com.cit.submit.dto.StudentSubmissionResponse;
import com.cit.submit.dto.SubmissionResponse;
import com.cit.submit.model.StudentSubmission;
import com.cit.submit.model.Submission;
import com.cit.submit.model.User;
import com.cit.submit.model.UserRole;
import com.cit.submit.repository.StudentSubmissionRepository;
import com.cit.submit.repository.SubmissionRepository;
import com.cit.submit.repository.UserRepository;

@Service
public class SubmissionService {

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private StudentSubmissionRepository studentSubmissionRepository;

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private SupabaseStorageService supabaseStorageService; //add

    /**
     * Create a new submission (only for TEACHER/ADMIN)
     */
    public SubmissionResponse createSubmission(CreateSubmissionRequest request, Long userId) throws Exception {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        if (!isManagerOrAdmin(user)) {
            throw new Exception("Only teachers and admins can create submissions");
        }

        if (request.getTitle() == null || request.getTitle().trim().isEmpty()) {
            throw new Exception("Title is required");
        }

        if (request.getDueDate() == null) {
            throw new Exception("Due date is required");
        }

        if (request.getDueDate().isBefore(LocalDateTime.now())) {
            throw new Exception("Due date must be in the future");
        }

        Submission submission = new Submission();
        submission.setTitle(request.getTitle());
        submission.setDescription(request.getDescription());
        submission.setDueDate(request.getDueDate());
        submission.setCreatedBy(user);
        submission.setSubmissionType(request.getSubmissionType() != null ? request.getSubmissionType() : "INDIVIDUAL");
        submission.setTeamCode(normalizeTeamCode(request.getTeamCode()));
        submission.setAllowLateSubmission(request.getAllowLateSubmission() != null ? request.getAllowLateSubmission() : false);
        submission.setMaxFileSizeMb(request.getMaxFileSizeMb() != null ? request.getMaxFileSizeMb() : 50);
        submission.setAllowedFileTypes(request.getAllowedFileTypes() != null ? request.getAllowedFileTypes() : "pdf,doc,docx,xlsx,xls,txt,zip,pptx");
        submission.setIsPublished(request.getIsPublished() != null ? request.getIsPublished() : false);

        submission = submissionRepository.save(submission);

        // If published, create student submissions for all eligible students
        if (submission.getIsPublished()) {
            createStudentSubmissions(submission);
        }

        return buildSubmissionResponse(submission);
    }

    /**
     * Update submission
     */
    public SubmissionResponse updateSubmission(Long submissionId, CreateSubmissionRequest request, Long userId) throws Exception {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new Exception("Submission not found"));

        if (!submission.getCreatedBy().getId().equals(userId) && !isAdmin(user)) {
            throw new Exception("You don't have permission to update this submission");
        }

        submission.setTitle(request.getTitle());
        submission.setDescription(request.getDescription());
        submission.setDueDate(request.getDueDate());
        submission.setSubmissionType(request.getSubmissionType());
        submission.setTeamCode(normalizeTeamCode(request.getTeamCode()));
        submission.setAllowLateSubmission(
    request.getAllowLateSubmission() != null
        ? request.getAllowLateSubmission()
        : false
);
        submission.setMaxFileSizeMb(request.getMaxFileSizeMb());
        submission.setAllowedFileTypes(request.getAllowedFileTypes());

        // If publishing for first time, create student submissions
        if (!submission.getIsPublished() && request.getIsPublished()) {
            submission.setIsPublished(true);
            submission = submissionRepository.save(submission);
            createStudentSubmissions(submission);
        } else {
            submission.setIsPublished(request.getIsPublished());
            submission = submissionRepository.save(submission);
        }

        return buildSubmissionResponse(submission);
    }

    /**
     * Get all submissions created by the user
     */
    public List<SubmissionResponse> getMySubmissions(Long userId) throws Exception {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        List<Submission> submissions = submissionRepository.findByCreatedByIdOrderByCreatedAtDesc(userId);

        return submissions.stream()
                .map(this::buildSubmissionResponse)
                .collect(Collectors.toList());
    }

public List<SubmissionResponse> getPublishedSubmissions(Long userId) throws Exception {
    User student = userRepository.findById(userId)
            .orElseThrow(() -> new Exception("User not found"));

    List<Submission> submissions = submissionRepository.findByIsPublishedTrue();

    String studentTeam = normalizeTeamCode(student.getTeamCode());

    return submissions.stream()
            .filter(s -> {
                String assignmentTeam = normalizeTeamCode(s.getTeamCode());

                return assignmentTeam == null ||
                        (studentTeam != null &&
                         assignmentTeam.equals(studentTeam));
            })
            .map(submission -> {
                SubmissionResponse response =
                        buildSubmissionResponse(submission);

                StudentSubmission studentSubmission =
                        studentSubmissionRepository
                                .findBySubmissionAndStudent(submission, student)
                                .orElse(null);

                if (studentSubmission != null) {
                    response.setStudentSubmissionStatus(
                            studentSubmission.getSubmissionStatus());
                    response.setStudentFileName(
                            studentSubmission.getFileName());
                    response.setStudentSubmittedAt(
                            studentSubmission.getSubmittedAt());
                    response.setStudentGrade(
                            studentSubmission.getGrade());
                    response.setStudentFeedback(
                            studentSubmission.getFeedback());
                } else {
                    response.setStudentSubmissionStatus("NOT_SUBMITTED");
                }

                return response;
            })
            .collect(Collectors.toList());
}
    /**
     * Get single submission with stats
     */
    /**
 * Get single submission with access validation
 */
public SubmissionResponse getSubmission(Long submissionId, Long userId) throws Exception {

    Submission submission = submissionRepository.findById(submissionId)
            .orElseThrow(() -> new Exception("Submission not found"));

    User user = userRepository.findById(userId)
            .orElseThrow(() -> new Exception("User not found"));

    // Student access validation
    if (user.getRole() == UserRole.STUDENT) {

        if (!Boolean.TRUE.equals(submission.getIsPublished())) {
            throw new Exception("This assignment is not published");
        }

        String assignmentTeam = normalizeTeamCode(submission.getTeamCode());
        String studentTeam = normalizeTeamCode(user.getTeamCode());

        // All Teams assignments are accessible to all students
        // Specific teams must match exactly
        if (assignmentTeam != null &&
                (studentTeam == null || !assignmentTeam.equals(studentTeam))) {
            throw new Exception("You are not authorized to view this assignment");
        }

    } else if (!submission.getCreatedBy().getId().equals(userId)
            && !isAdmin(user)) {

        throw new Exception("You don't have permission to view this submission");
    }

    return buildSubmissionResponse(submission);
}

    /**
     * Delete submission
     */
    public void deleteSubmission(Long submissionId, Long userId) throws Exception {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new Exception("Submission not found"));

        if (!submission.getCreatedBy().getId().equals(userId) && !isAdmin(user)) {
            throw new Exception("You don't have permission to delete this submission");
        }

        // Delete all student submissions first
        List<StudentSubmission> studentSubmissions = studentSubmissionRepository.findBySubmissionOrderBySubmittedAtDesc(submission);
        studentSubmissionRepository.deleteAll(studentSubmissions);

        submissionRepository.deleteById(submissionId);
    }

    /**
     * Publish submission
     */
    public SubmissionResponse publishSubmission(Long submissionId, Long userId) throws Exception {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new Exception("Submission not found"));

        if (!submission.getCreatedBy().getId().equals(userId) && !isAdmin(user)) {
            throw new Exception("You don't have permission to publish this submission");
        }

        if (submission.getIsPublished()) {
            throw new Exception("Submission is already published");
        }

        submission.setIsPublished(true);
        submission = submissionRepository.save(submission);

        // Create student submissions
        createStudentSubmissions(submission);

        return buildSubmissionResponse(submission);
    }

    /**
     * Get submissions for a specific team
     */
    public List<SubmissionResponse> getSubmissionsForTeam(String teamCode) throws Exception {
        List<Submission> submissions = submissionRepository.findByTeamCodeOrderByCreatedAtDesc(teamCode);
        return submissions.stream()
                .map(this::buildSubmissionResponse)
                .collect(Collectors.toList());
    }


/**
 * Get all student submissions for a specific submission
 */
public List<StudentSubmissionResponse> getStudentSubmissions(
        Long submissionId, Long userId) throws Exception {

    User user = userRepository.findById(userId)
            .orElseThrow(() -> new Exception("User not found"));

    Submission submission = submissionRepository.findById(submissionId)
            .orElseThrow(() -> new Exception("Submission not found"));

    if (!submission.getCreatedBy().getId().equals(userId)
            && !isAdmin(user)) {
        throw new Exception(
                "You don't have permission to view these submissions");
    }

    List<StudentSubmission> studentSubmissions =
            studentSubmissionRepository
                    .findBySubmissionOrderBySubmittedAtDesc(submission);

    return studentSubmissions.stream()
            .map(ss -> {
                StudentSubmissionResponse response =
                        new StudentSubmissionResponse(ss);

                if (ss.getFileUrl() != null
                        && !ss.getFileUrl().isBlank()) {
                    response.setFileSignedUrl(
                            supabaseStorageService
                                    .createStudentSubmissionSignedUrl(
                                            ss.getFileUrl()
                                    )
                    );
                }

                return response;
            })
            .collect(Collectors.toList());
        }


    /**
     * Grade a student submission
     */
    public StudentSubmissionResponse gradeSubmission(Long studentSubmissionId, Double grade, String feedback, Long userId) throws Exception {
        User grader = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        if (!isManagerOrAdmin(grader)) {
            throw new Exception("Only teachers and admins can grade submissions");
        }

        StudentSubmission ss = studentSubmissionRepository.findById(studentSubmissionId)
                .orElseThrow(() -> new Exception("Student submission not found"));

        if (grade < 0 || grade > 100) {
            throw new Exception("Grade must be between 0 and 100");
        }

        ss.setGrade(grade);
        ss.setFeedback(feedback);
        ss.setGradedAt(LocalDateTime.now());
        ss.setGradedByUserId(userId);
        ss.setSubmissionStatus("GRADED");

        ss = studentSubmissionRepository.save(ss);
        return new StudentSubmissionResponse(ss);
    }

    /**
     * Helper methods
     */
    private void createStudentSubmissions(Submission submission) {
        List<User> students;

        if (submission.getTeamCode() != null) {
            // Get students from specific team
            students = userRepository.findAll().stream()
                    .filter(u -> submission.getTeamCode().equals(u.getTeamCode()) && u.getRole().toString().equals("STUDENT"))
                    .collect(Collectors.toList());
        } else {
            // Get all students
            students = userRepository.findAll().stream()
                    .filter(u -> u.getRole().toString().equals("STUDENT"))
                    .collect(Collectors.toList());
        }

        for (User student : students) {
            // Check if entry already exists
            if (studentSubmissionRepository.findBySubmissionAndStudent(submission, student).isEmpty()) {
                StudentSubmission ss = new StudentSubmission();
                ss.setSubmission(submission);
                ss.setStudent(student);
                ss.setSubmissionStatus("NOT_SUBMITTED");
                studentSubmissionRepository.save(ss);
            }
        }
    }

    private SubmissionResponse buildSubmissionResponse(Submission submission) {
        SubmissionResponse response = new SubmissionResponse(submission);

        // Calculate stats
        long totalStudents = studentSubmissionRepository.findBySubmissionOrderBySubmittedAtDesc(submission).size();
        long submittedCount = studentSubmissionRepository.countBySubmissionIdAndSubmissionStatus(submission.getId(), "SUBMITTED");
        long gradedCount = studentSubmissionRepository.countBySubmissionIdAndSubmissionStatus(submission.getId(), "GRADED");

        response.setTotalStudents(totalStudents);
        response.setSubmittedCount(submittedCount);
        response.setGradedCount(gradedCount);

        return response;
    }

    private boolean isManagerOrAdmin(User user) {
        String role = user.getRole().toString();
        return role.equals("TEACHER") || role.equals("ADMIN");
    }

    private boolean isAdmin(User user) {
        return user.getRole().toString().equals("ADMIN");
    }
    
    private String normalizeTeamCode(String teamCode) {
    if (teamCode == null || teamCode.isBlank()) {
        return null;
    }

    return teamCode.trim();
}

/**
 * Upload a student's assignment file
 */
public StudentSubmissionResponse uploadStudentFile(
        Long submissionId,
        Long userId,
        org.springframework.web.multipart.MultipartFile file) throws Exception {

    User student = userRepository.findById(userId)
            .orElseThrow(() -> new Exception("User not found"));

    if (student.getRole() != UserRole.STUDENT) {
        throw new Exception("Only students can upload assignment files");
    }

    Submission submission = submissionRepository.findById(submissionId)
            .orElseThrow(() -> new Exception("Assignment not found"));

    if (!Boolean.TRUE.equals(submission.getIsPublished())) {
        throw new Exception("This assignment is not published");
    }

    // Check team access
String assignmentTeam = normalizeTeamCode(submission.getTeamCode());
String studentTeam = normalizeTeamCode(student.getTeamCode());

if (assignmentTeam != null &&
        (studentTeam == null || !assignmentTeam.equals(studentTeam))) {
    throw new Exception("You are not authorized to submit to this assignment");
}

    if (file == null || file.isEmpty()) {
        throw new Exception("Please select a file");
    }

    // Check file extension
    String filename = file.getOriginalFilename();

    if (filename == null || !filename.contains(".")) {
        throw new Exception("Invalid file name");
    }

    String extension = filename.substring(filename.lastIndexOf(".") + 1)
            .toLowerCase(java.util.Locale.ROOT);

    String allowedTypes = submission.getAllowedFileTypes();

    if (allowedTypes == null || allowedTypes.isBlank()) {
        throw new Exception("No file types are configured for this assignment");
    }

    allowedTypes = allowedTypes.replace("[", "")
            .replace("]", "")
            .replace("\"", "")
            .replace("'", "");

    boolean allowed = java.util.Arrays.stream(allowedTypes.split(","))
            .map(String::trim)
            .map(type -> type.replaceFirst("^\\.", ""))
            .anyMatch(type -> type.equalsIgnoreCase(extension));

    if (!allowed) {
        throw new Exception("File type not allowed: " + extension);
    }

    // Check maximum file size
    int maxSizeMb = submission.getMaxFileSizeMb() != null
            ? submission.getMaxFileSizeMb() : 50;

    long maxSizeBytes = maxSizeMb * 1024L * 1024L;

    if (file.getSize() > maxSizeBytes) {
        throw new Exception("File exceeds the maximum size of "
                + maxSizeMb + " MB");
    }

    // Check deadline
    boolean isLate = LocalDateTime.now().isAfter(submission.getDueDate());

    if (isLate && !Boolean.TRUE.equals(submission.getAllowLateSubmission())) {
        throw new Exception("The assignment deadline has passed");
    }

    // Find or create the student's submission record
    StudentSubmission studentSubmission =
            studentSubmissionRepository
                    .findBySubmissionAndStudent(submission, student)
                    .orElseGet(() -> {
                        StudentSubmission ss = new StudentSubmission();
                        ss.setSubmission(submission);
                        ss.setStudent(student);
                        return ss;
                    });

    // Upload file to Supabase Storage
    String filePath = supabaseStorageService.uploadFile(
            file,
            submissionId,
            userId
    );

    // Save submission details in the database
    studentSubmission.setFileUrl(filePath);
    studentSubmission.setFileName(filename);
    studentSubmission.setFileSizeMb(
            file.getSize() / (1024.0 * 1024.0)
    );
    studentSubmission.setSubmittedAt(LocalDateTime.now());
    studentSubmission.setIsLate(isLate);
    studentSubmission.setSubmissionStatus("SUBMITTED");

    StudentSubmission saved =
            studentSubmissionRepository.save(studentSubmission);

    return new StudentSubmissionResponse(saved);
}

}