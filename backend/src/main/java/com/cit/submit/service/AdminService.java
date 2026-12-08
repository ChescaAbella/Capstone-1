
package com.cit.submit.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.cit.submit.dto.AuditLogResponse;
import com.cit.submit.dto.UserAdminRequest;
import com.cit.submit.dto.UserAdminResponse;
import com.cit.submit.model.AuditLog;
import com.cit.submit.model.User;
import com.cit.submit.model.UserRole;
import com.cit.submit.repository.AuditLogRepository;
import com.cit.submit.repository.UserRepository;

@Service
public class AdminService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    // Verify if user is admin
    public boolean isAdmin(Long userId) throws Exception {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        return user.getRole() == UserRole.ADMIN;
    }

    // Get all users
    public List<UserAdminResponse> getAllUsers(Long adminId)
            throws Exception {

        if (!isAdmin(adminId)) {
            throw new Exception(
                    "Access denied: Only admins can view users");
        }

        return userRepository.findAll().stream()
                .map(this::convertToAdminResponse)
                .collect(Collectors.toList());
    }

    // Get user details
    public UserAdminResponse getUserById(
            Long userId, Long adminId) throws Exception {

        if (!isAdmin(adminId)) {
            throw new Exception(
                    "Access denied: Only admins can view users");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        return convertToAdminResponse(user);
    }

    // Create new Teacher account (Admin only)
    public UserAdminResponse createUser(
            UserAdminRequest request, Long adminId) throws Exception {

        if (!isAdmin(adminId)) {
            throw new Exception(
                    "Access denied: Only admins can create users");
        }

        if (request == null) {
            throw new Exception("User information is required.");
        }

        // Validate name
        if (request.getName() == null ||
                request.getName().isBlank()) {
            throw new Exception("Teacher name is required.");
        }

        // Validate email
        if (request.getEmail() == null ||
                request.getEmail().isBlank()) {
            throw new Exception("Teacher email is required.");
        }

        String email = request.getEmail().trim().toLowerCase();

        if (!EmailValidationService.isValidInstitutionalEmail(email)) {
            throw new Exception(
                    "Invalid institutional email domain.");
        }

        // Check duplicate email
        if (userRepository.existsByEmail(email)) {
            throw new Exception("Email already registered.");
        }

        // Only Teacher accounts can be created using this method
        if (request.getRole() != UserRole.TEACHER) {
            throw new Exception(
                    "Only Teacher accounts can be created here.");
        }

        // Create Teacher account
        User user = new User();

        user.setName(request.getName().trim());
        user.setEmail(email);
        user.setRole(UserRole.TEACHER);

        // Teachers use Google authentication only
        user.setPasswordHash(null);
        user.setAuthProvider("google");

        // Activate and pre-verify the account
        user.setAccountStatus("ACTIVE");
        user.setActive(true);
        user.setEmailVerified(true);

        // Optional teacher information
        user.setFacultyId(request.getFacultyId());
        user.setDepartment(request.getDepartment());

        user = userRepository.save(user);

        // Log the action
        logAuditEvent(
                adminId,
                user.getId(),
                "CREATE",
                "Created teacher account: " + user.getEmail(),
                null
        );

        return convertToAdminResponse(user);
    }

    // Update user (Admin only)
    public UserAdminResponse updateUser(
            Long userId,
            UserAdminRequest request,
            Long adminId) throws Exception {

        if (!isAdmin(adminId)) {
            throw new Exception(
                    "Access denied: Only admins can update users");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        StringBuilder changedFields = new StringBuilder();

        // Update name
        if (request.getName() != null &&
                !request.getName().equals(user.getName())) {

            changedFields.append("name: ")
                    .append(user.getName())
                    .append(" -> ")
                    .append(request.getName())
                    .append("; ");

            user.setName(request.getName());
        }

        // Update role
        if (request.getRole() != null &&
                !request.getRole().equals(user.getRole())) {

            changedFields.append("role: ")
                    .append(user.getRole())
                    .append(" -> ")
                    .append(request.getRole())
                    .append("; ");

            user.setRole(request.getRole());

            // Keep student and teacher authentication passwordless
            if (request.getRole() == UserRole.STUDENT ||
                    request.getRole() == UserRole.TEACHER) {

                user.setPasswordHash(null);
                user.setAuthProvider("google");
            }
        }

        // Update role-specific ID
        if (request.getRole() == UserRole.STUDENT) {

            if (request.getStudentId() != null &&
                    !request.getStudentId().equals(user.getStudentId())) {

                changedFields.append("studentId: ")
                        .append(user.getStudentId())
                        .append(" -> ")
                        .append(request.getStudentId())
                        .append("; ");

                user.setStudentId(request.getStudentId());
            }

            if (request.getTeamCode() != null &&
                    !request.getTeamCode().equals(user.getTeamCode())) {

                changedFields.append("teamCode: ")
                        .append(user.getTeamCode())
                        .append(" -> ")
                        .append(request.getTeamCode())
                        .append("; ");

                user.setTeamCode(request.getTeamCode());
            }

        } else if (request.getRole() == UserRole.TEACHER ||
                request.getRole() == UserRole.ADMIN) {

            if (request.getFacultyId() != null &&
                    !request.getFacultyId().equals(user.getFacultyId())) {

                changedFields.append("facultyId: ")
                        .append(user.getFacultyId())
                        .append(" -> ")
                        .append(request.getFacultyId())
                        .append("; ");

                user.setFacultyId(request.getFacultyId());
            }

            if (request.getDepartment() != null &&
                    !request.getDepartment().equals(user.getDepartment())) {

                changedFields.append("department: ")
                        .append(user.getDepartment())
                        .append(" -> ")
                        .append(request.getDepartment())
                        .append("; ");

                user.setDepartment(request.getDepartment());
            }
        }

        // Update active status
        if (request.getActive() != null &&
                !request.getActive().equals(user.getActive())) {

            changedFields.append("active: ")
                    .append(user.getActive())
                    .append(" -> ")
                    .append(request.getActive())
                    .append("; ");

            user.setActive(request.getActive());

            user.setAccountStatus(
                    request.getActive() ? "ACTIVE" : "DEACTIVATED");
        }

        user = userRepository.save(user);

        // Log the action
        logAuditEvent(
                adminId,
                userId,
                "UPDATE",
                "Updated user: " + user.getEmail(),
                changedFields.toString()
        );

        return convertToAdminResponse(user);
    }

    // Change user role
    public UserAdminResponse changeRole(
            Long userId,
            UserRole newRole,
            Long adminId) throws Exception {

        if (!isAdmin(adminId)) {
            throw new Exception(
                    "Access denied: Only admins can change roles");
        }

        if (newRole == null) {
            throw new Exception("Invalid role");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        UserRole oldRole = user.getRole();

        user.setRole(newRole);

        if (newRole == UserRole.STUDENT ||
                newRole == UserRole.TEACHER) {

            user.setPasswordHash(null);
            user.setAuthProvider("google");
        }

        user = userRepository.save(user);

        // Log the action
        logAuditEvent(
                adminId,
                userId,
                "ROLE_CHANGE",
                "Changed role for: " + user.getEmail(),
                "role: " + oldRole + " -> " + newRole
        );

        return convertToAdminResponse(user);
    }

    // Deactivate user
    public UserAdminResponse deactivateUser(
            Long userId, Long adminId) throws Exception {

        if (!isAdmin(adminId)) {
            throw new Exception(
                    "Access denied: Only admins can deactivate users");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        if (!user.getActive()) {
            throw new Exception("User is already deactivated");
        }

        user.setActive(false);
        user.setAccountStatus("DEACTIVATED");

        user = userRepository.save(user);

        // Log the action
        logAuditEvent(
                adminId,
                userId,
                "DEACTIVATE",
                "Deactivated user: " + user.getEmail(),
                null
        );

        return convertToAdminResponse(user);
    }

    // Reactivate user
    public UserAdminResponse reactivateUser(
            Long userId, Long adminId) throws Exception {

        if (!isAdmin(adminId)) {
            throw new Exception(
                    "Access denied: Only admins can reactivate users");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        if (user.getActive()) {
            throw new Exception("User is already active");
        }

        user.setActive(true);
        user.setAccountStatus("ACTIVE");

        user = userRepository.save(user);

        // Log the action
        logAuditEvent(
                adminId,
                userId,
                "REACTIVATE",
                "Reactivated user: " + user.getEmail(),
                null
        );

        return convertToAdminResponse(user);
    }

    // Get audit logs
    public List<AuditLogResponse> getAuditLogs(Long adminId)
            throws Exception {

        if (!isAdmin(adminId)) {
            throw new Exception(
                    "Access denied: Only admins can view audit logs");
        }

        return auditLogRepository.findAll().stream()
                .sorted((a, b) ->
                        b.getTimestamp().compareTo(a.getTimestamp()))
                .map(this::convertToAuditLogResponse)
                .collect(Collectors.toList());
    }

    // Get audit logs for specific user
    public List<AuditLogResponse> getAuditLogsForUser(
            Long userId, Long adminId) throws Exception {

        if (!isAdmin(adminId)) {
            throw new Exception(
                    "Access denied: Only admins can view audit logs");
        }

        return auditLogRepository
                .findByTargetUserIdOrderByTimestampDesc(userId)
                .stream()
                .map(this::convertToAuditLogResponse)
                .collect(Collectors.toList());
    }

    // Helper methods
    private void logAuditEvent(
            Long adminId,
            Long targetUserId,
            String action,
            String description,
            String changedFields) {

        AuditLog log = new AuditLog();

        log.setAdminId(adminId);
        log.setTargetUserId(targetUserId);
        log.setAction(action);
        log.setDescription(description);
        log.setChangedFields(changedFields);
        log.setTimestamp(LocalDateTime.now());

        auditLogRepository.save(log);
    }

    private UserAdminResponse convertToAdminResponse(User user) {

        UserAdminResponse response = new UserAdminResponse();

        response.setId(user.getId());
        response.setName(user.getName());
        response.setEmail(user.getEmail());
        response.setRole(user.getRole());

        // Set role-specific ID based on role
        if (user.getRole() == UserRole.STUDENT) {

            response.setStudentId(user.getStudentId());
            response.setTeamCode(user.getTeamCode());

        } else if (user.getRole() == UserRole.TEACHER ||
                user.getRole() == UserRole.ADMIN) {

            response.setFacultyId(user.getFacultyId());
            response.setDepartment(user.getDepartment());
        }

        response.setActive(user.getActive());
        response.setEmailVerified(user.getEmailVerified());
        response.setIsProfileComplete(user.getIsProfileComplete());
        response.setAccountStatus(user.getAccountStatus());

        response.setCreatedAt(
                user.getCreatedAt() != null
                        ? user.getCreatedAt().toString()
                        : null
        );

        response.setApprovedAt(
                user.getApprovedAt() != null
                        ? user.getApprovedAt().toString()
                        : null
        );

        return response;
    }

    private AuditLogResponse convertToAuditLogResponse(AuditLog log) {

        User admin = userRepository
                .findById(log.getAdminId())
                .orElse(null);

        User targetUser = userRepository
                .findById(log.getTargetUserId())
                .orElse(null);

        return new AuditLogResponse(
                log.getId(),
                log.getAdminId(),
                admin != null ? admin.getName() : "Unknown",
                log.getTargetUserId(),
                targetUser != null ? targetUser.getEmail() : "Unknown",
                log.getAction(),
                log.getDescription(),
                log.getChangedFields(),
                log.getTimestamp()
        );
    }
}
