package com.cit.submit.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.cit.submit.dto.UserAdminResponse;
import com.cit.submit.dto.UserProfileRequest;
import com.cit.submit.dto.UserProfileResponse;
import com.cit.submit.service.UserService;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired
    private UserService userService;

    @GetMapping("/{id}")
    public ResponseEntity<?> getUserProfile(@PathVariable Long id) {
        try {
            UserProfileResponse profile = userService.getUserProfile(id);
            return ResponseEntity.ok(profile);
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateUserProfile(
            @PathVariable Long id,
            @RequestBody UserProfileRequest request) {
        try {
            UserProfileResponse profile =
                    userService.updateUserProfile(id, request);

            return ResponseEntity.ok(profile);
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse(e.getMessage()));
        }
    }

   @PutMapping(
        value = "/{id}/photo",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
)
public ResponseEntity<?> uploadProfilePhoto(
        @PathVariable("id") Long id,
        Authentication authentication,
        @RequestParam("photo") MultipartFile photo) {

    try {
        if (authentication == null
                || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401)
                    .body(new ErrorResponse("Authentication required"));
        }

        UserProfileResponse profile =
                userService.uploadProfilePhoto(
                        authentication.getName(),
                        id,
                        photo
                );

        return ResponseEntity.ok(profile);

    } catch (Exception e) {
        return ResponseEntity.badRequest()
                .body(new ErrorResponse(e.getMessage()));
    }
}
    @GetMapping("/class-members")
    public ResponseEntity<?> getClassMembers(
            @RequestHeader("X-User-Id") Long userId) {
        try {
            List<UserAdminResponse> members =
                    userService.getClassMembers(userId);

            return ResponseEntity.ok(members);
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse(e.getMessage()));
        }
    }

    static class ErrorResponse {
        public String error;

        public ErrorResponse(String error) {
            this.error = error;
        }
    }
}
