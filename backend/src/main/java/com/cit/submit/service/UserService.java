
package com.cit.submit.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cit.submit.dto.UserAdminResponse;
import com.cit.submit.dto.UserProfileRequest;
import com.cit.submit.dto.UserProfileResponse;
import com.cit.submit.model.User;
import com.cit.submit.model.UserRole;
import com.cit.submit.repository.UserRepository;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SupabaseStorageService supabaseStorageService;

    /**
     * Get user profile
     */
    public UserProfileResponse getUserProfile(Long userId)
            throws Exception {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        return buildProfileResponse(user);
    }

    /**
     * Update user profile
     */
    public UserProfileResponse updateUserProfile(
            Long userId,
            UserProfileRequest request) throws Exception {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        if (request.getName() == null
                || request.getName().trim().isEmpty()) {
            throw new Exception("Name is required");
        }

        if (request.getName().trim().length() < 2) {
            throw new Exception("Name must be at least 2 characters");
        }

        user.setName(request.getName().trim());

        if (user.getRole() == UserRole.STUDENT) {

            if (request.getStudentId() != null) {
                user.setStudentId(request.getStudentId());
            }

            if (request.getTeamCode() != null) {
                user.setTeamCode(request.getTeamCode());
            }

        } else if (user.getRole() == UserRole.TEACHER
                || user.getRole() == UserRole.ADMIN) {

            if (request.getDepartment() != null) {
                user.setDepartment(request.getDepartment());
            }

            if (request.getFacultyId() != null) {
                user.setFacultyId(request.getFacultyId());
            }
        }

        user = userRepository.save(user);

        return buildProfileResponse(user);
    }

    /**
     * Upload student or teacher profile photo to Supabase
     */
    public UserProfileResponse uploadProfilePhoto(
            String authenticatedEmail,
            Long userId,
            MultipartFile file) throws Exception {

        User user = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new Exception("User not found"));

        // Make sure users can only update their own profile photo.
        if (!user.getId().equals(userId)) {
            throw new Exception(
                    "You are not authorized to update this profile");
        }

        // Only students and teachers can upload profile photos.
        if (user.getRole() != UserRole.STUDENT
                && user.getRole() != UserRole.TEACHER) {
            throw new Exception(
                    "Only students and teachers can upload profile photos");
        }

        if (file == null || file.isEmpty()) {
            throw new Exception("Please select a profile photo");
        }

        // Upload the photo using the user's ID and role.
        String filePath = supabaseStorageService.uploadProfilePhoto(
                file,
                user.getId(),
                user.getRole().name()
        );

        // Save the uploaded file path in the database.
        user.setPictureUrl(filePath);
        user = userRepository.save(user);

        return buildProfileResponse(user);
    }

    /**
     * Build user profile response
     */
    private UserProfileResponse buildProfileResponse(User user) {

        String photoUrl = user.getPictureUrl();

        if (photoUrl != null && !photoUrl.isBlank()) {

            if (!photoUrl.startsWith("https://")
                    && !photoUrl.startsWith("http://")) {
                try {
                    photoUrl = supabaseStorageService
                            .createProfilePhotoSignedUrl(photoUrl);
                } catch (Exception e) {
                    photoUrl = null;
                }
            }
        }

        return new UserProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().toString(),
                user.getStudentId(),
                user.getTeamCode(),
                photoUrl,
                user.getFacultyId(),
                user.getDepartment()
        );
    }

    /**
     * Get class members
     */
    public List<UserAdminResponse> getClassMembers(Long userId)
            throws Exception {

        User requester = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        if (requester.getRole() != UserRole.TEACHER
                && requester.getRole() != UserRole.ADMIN) {

            throw new Exception(
                    "Only teachers and admins can view class members");
        }

        return userRepository.findAll().stream()
                .filter(user -> user.getRole() == UserRole.STUDENT)
                .map(user -> new UserAdminResponse(
                        user.getId(),
                        user.getName(),
                        user.getEmail(),
                        user.getRole(),
                        user.getStudentId(),
                        user.getFacultyId(),
                        user.getTeamCode(),
                        user.getDepartment(),
                        user.getActive(),
                        user.getEmailVerified(),
                        user.getIsProfileComplete(),
                        user.getAccountStatus(),
                        user.getCreatedAt() != null
                                ? user.getCreatedAt().toString()
                                : null,
                        user.getApprovedAt() != null
                                ? user.getApprovedAt().toString()
                                : null
                ))
                .collect(Collectors.toList());
    }
}
