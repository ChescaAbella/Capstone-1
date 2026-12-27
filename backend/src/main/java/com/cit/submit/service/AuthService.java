
package com.cit.submit.service;

import java.util.Collections;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import com.cit.submit.dto.LoginResponse;
import com.cit.submit.dto.RegisterRequest;
import com.cit.submit.dto.StudentImportResponse;
import com.cit.submit.model.User;
import com.cit.submit.model.UserRole;
import com.cit.submit.repository.UserRepository;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StudentImportService studentImportService;

    @Value("${google.client-id:}")
    private String googleClientId;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();


    // ==========================================
    // ADMIN EMAIL/PASSWORD LOGIN
    // ==========================================

public LoginResponse login(String email, String password)
        throws Exception {

    if (email == null || email.isBlank()) {
        throw new Exception("Email is required.");
    }

    if (password == null || password.isBlank()) {
        throw new Exception("Password is required.");
    }

    email = email.trim().toLowerCase();

    User user = userRepository.findByEmail(email)
            .orElseThrow(() ->
                    new Exception("Invalid email or password."));

    // Only Admin can use email/password login
    if (user.getRole() != UserRole.ADMIN) {
        throw new Exception(
                "Please use Google login for your account.");
    }

   if (!Boolean.TRUE.equals(user.getActive()) ||
        (user.getAccountStatus() != null &&
         !user.getAccountStatus().equalsIgnoreCase("ACTIVE") &&
         !user.getAccountStatus().equalsIgnoreCase("APPROVED"))) {

    throw new Exception("Your account is inactive.");
}

    if (!Boolean.TRUE.equals(user.getEmailVerified())) {
        throw new Exception("Email not verified.");
    }

    if (user.getPasswordHash() == null ||
            !passwordEncoder.matches(
                    password, user.getPasswordHash())) {
        throw new Exception("Invalid email or password.");
    }

    String token = generateToken(user);

    return new LoginResponse(
            token,
            new LoginResponse.UserInfo(
                    user.getId(),
                    user.getEmail(),
                    user.getRole().toString(),
                    user.getName()
            )
    );
}

    
    // ==========================================
    // STUDENT MANUAL REGISTRATION DISABLED
    // ==========================================

    public LoginResponse registerManual(RegisterRequest request)
            throws Exception {

        throw new Exception(
                "Student registration is disabled. Please use Google login."
        );
    }


    // ==========================================
    // OTHER OAUTH REGISTRATION DISABLED
    // ==========================================

    public LoginResponse registerOAuth(
            String email,
            String name,
            String oauthProvider
    ) throws Exception {

        throw new Exception(
                "Please use the authorized Google student login."
        );
    }


    // ==========================================
    // VERIFY GOOGLE ID TOKEN
    // ==========================================

    private GoogleIdToken.Payload verifyGoogleToken(String googleToken)
            throws Exception {

        if (googleClientId == null || googleClientId.isBlank()) {
            throw new Exception(
                    "Google Client ID is not configured in the backend."
            );
        }

        if (googleToken == null || googleToken.isBlank()) {
            throw new Exception("Google ID token is missing.");
        }

        GoogleIdTokenVerifier verifier =
                new GoogleIdTokenVerifier.Builder(
                        GoogleNetHttpTransport.newTrustedTransport(),
                        GsonFactory.getDefaultInstance()
                )
                        .setAudience(
                                Collections.singletonList(googleClientId)
                        )
                        .build();

        GoogleIdToken idToken = verifier.verify(googleToken);

        if (idToken == null) {
            throw new Exception(
                    "Invalid Google ID token. Please sign in again."
            );
        }

        GoogleIdToken.Payload payload = idToken.getPayload();

        // Check Google email verification
        Object emailVerified = payload.get("email_verified");

        if (!Boolean.TRUE.equals(emailVerified) &&
                !"true".equalsIgnoreCase(
                        String.valueOf(emailVerified)
                )) {

            throw new Exception(
                    "Your Google email address has not been verified."
            );
        }

        return payload;
    }


    // ==========================================
    // STUDENT AND TEACHER GOOGLE LOGIN
    // ==========================================
   
public LoginResponse authenticateWithGoogle(String googleToken)
        throws Exception {

    try {
        // 1. Verify Google token
        GoogleIdToken.Payload payload =
                verifyGoogleToken(googleToken);

        String email = payload.getEmail();
        String name = (String) payload.get("name");
        String picture = (String) payload.get("picture");

        if (email == null || email.isBlank()) {
            throw new Exception("Email not found in Google token.");
        }

        email = email.trim().toLowerCase();

        // 2. Validate institutional email
        if (!EmailValidationService.isValidInstitutionalEmail(email)) {
            throw new Exception(
                    "Please use an allowed institutional Google email.");
        }

        // 3. Find existing account
        User user = userRepository.findByEmail(email)
                .orElse(null);

        // 4. Check account role
        if (user != null && user.getRole() == UserRole.ADMIN) {
            throw new Exception(
                    "Administrators must use email and password login.");
        }

        StudentImportResponse studentImport = null;

        if (user == null || user.getRole() == UserRole.STUDENT) {

            // Students must be authorized by a teacher
            studentImport =
                    studentImportService.getStudentByEmail(email);

            if (user == null) {
                user = new User();
                user.setEmail(email);
                user.setRole(UserRole.STUDENT);
                user.setPasswordHash(null);
            }

            user.setTeamCode(studentImport.getTeamCode());
            user.setStudentId(studentImport.getStudentId());

            // Mark student as registered after successful login
        } else if (user.getRole() == UserRole.TEACHER) {

            // Teacher must already be registered by Admin
            if (user.getAccountStatus() != null &&
                    !"ACTIVE".equalsIgnoreCase(user.getAccountStatus())) {
                throw new Exception("Your teacher account is inactive.");
            }

            // Teachers do not use passwords
            user.setPasswordHash(null);

        } else {
            throw new Exception("This account is not authorized.");
        }

       // 5. Update Google account information
        user.setAuthProvider("google");
        user.setEmailVerified(true);
        user.setAccountStatus("ACTIVE");
        
       // Only update name if the database name is empty
         if (user.getName() == null || user.getName().isBlank()) {
            if (name != null && !name.isBlank()) {
                user.setName(name);
            } else {
                user.setName(email.substring(0, email.indexOf("@")));
            }
        }

// Only update picture if the database picture is empty
if (user.getPictureUrl() == null || user.getPictureUrl().isBlank()) {
    if (picture != null && !picture.isBlank()) {
        user.setPictureUrl(picture);
    }
}

        // 6. Save account
        user = userRepository.save(user);

        // 7. Mark authorized student as registered
        if (user.getRole() == UserRole.STUDENT) {
            studentImportService.markStudentAsRegistered(email);
        }

        // 8. Generate token
        String token = generateToken(user);

        return new LoginResponse(
                token,
                new LoginResponse.UserInfo(
                        user.getId(),
                        user.getEmail(),
                        user.getRole().toString(),
                        user.getName()
                )
        );

    } catch (Exception e) {
        throw new Exception(
                "Google login failed: " + e.getMessage(), e);
    }
}


    // ==========================================
    // EMAIL VERIFICATION
    // ==========================================

    public void verifyEmail(String token) throws Exception {

        throw new Exception(
                "Email verification is not implemented."
        );
    }


    // ==========================================
    // GENERATE AUTHENTICATION TOKEN
    // ==========================================

    private String generateToken(User user) {

        String payload =
                user.getId() + ":" +
                user.getEmail() + ":" +
                System.currentTimeMillis();

        return java.util.Base64.getEncoder()
                .encodeToString(payload.getBytes())
                + "." + UUID.randomUUID();
    }

}
