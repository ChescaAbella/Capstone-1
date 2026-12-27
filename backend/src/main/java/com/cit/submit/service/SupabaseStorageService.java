
package com.cit.submit.service;

import java.net.URI;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

@Service
public class SupabaseStorageService {

    private final RestClient restClient;

    @Value("${supabase.storage.bucket}")
    private String bucket;

    @Value("${supabase.storage.profile-bucket}")
    private String profileBucket;

    @Value("${supabase.storage.url}")
    private String supabaseUrl;

    @Value("${supabase.storage.service-role-key}")
    private String serviceRoleKey;

    private static final long MAX_PROFILE_SIZE = 5L * 1024 * 1024;

    public SupabaseStorageService(RestClient supabaseStorageRestClient) {
        this.restClient = supabaseStorageRestClient;
    }

    // Upload assignment file
    public String uploadFile(
            MultipartFile file,
            Long submissionId,
            Long studentId) throws Exception {

        if (file == null || file.isEmpty()) {
            throw new Exception("Please select a file to upload.");
        }

        String originalFilename = file.getOriginalFilename();

        if (originalFilename == null || originalFilename.isBlank()) {
            throw new Exception("Invalid file name.");
        }

        String extension = "";
        int dotIndex = originalFilename.lastIndexOf(".");

        if (dotIndex >= 0) {
            extension = originalFilename.substring(dotIndex).toLowerCase();
        }

        String filePath = submissionId + "/"
                + studentId + "/"
                + UUID.randomUUID() + extension;

        String contentType = file.getContentType() != null
                ? file.getContentType()
                : MediaType.APPLICATION_OCTET_STREAM_VALUE;

        restClient.post()
                .uri("/object/" + bucket + "/" + filePath)
                .header("apikey", serviceRoleKey)
                .header("Authorization", "Bearer " + serviceRoleKey)
                .contentType(MediaType.parseMediaType(contentType))
                .body(file.getBytes())
                .retrieve()
                .toBodilessEntity();

        return filePath;
    }

    
// Upload profile photo for students and teachers
public String uploadProfilePhoto(
        MultipartFile file,
        Long userId,
        String role) throws Exception {

    if (file == null || file.isEmpty()) {
        throw new Exception("Please select a profile photo.");
    }

    if (file.getSize() > MAX_PROFILE_SIZE) {
        throw new Exception("Profile photo must not exceed 5 MB.");
    }

    String contentType = file.getContentType();

    if (contentType == null ||
            !(contentType.equalsIgnoreCase("image/jpeg")
            || contentType.equalsIgnoreCase("image/png")
            || contentType.equalsIgnoreCase("image/webp"))) {
        throw new Exception("Only JPEG, PNG, and WebP images are allowed.");
    }

    String extension;

    switch (contentType.toLowerCase()) {
        case "image/jpeg":
            extension = ".jpg";
            break;
        case "image/png":
            extension = ".png";
            break;
        case "image/webp":
            extension = ".webp";
            break;
        default:
            throw new Exception("Unsupported image format.");
    }

    String folder = "students";

    if ("TEACHER".equalsIgnoreCase(role)) {
        folder = "teachers";
    }

    String filePath = folder + "/"
            + userId + "/"
            + UUID.randomUUID() + extension;

    restClient.post()
            .uri("/object/" + profileBucket + "/" + filePath)
            .header("apikey", serviceRoleKey)
            .header("Authorization", "Bearer " + serviceRoleKey)
            .contentType(MediaType.parseMediaType(contentType))
            .body(file.getBytes())
            .retrieve()
            .toBodilessEntity();

    System.out.println("PROFILE PHOTO UPLOADED: " + filePath);

    return filePath;
}


    // Generate temporary URL for teacher profile photo
    public String createProfilePhotoSignedUrl(String filePath) {

        if (filePath == null || filePath.isBlank()) {
            System.out.println("FILE PATH IS EMPTY");
            return null;
        }

        try {
            URI requestUri = URI.create(
                    supabaseUrl + "/storage/v1/object/sign/"
                    + profileBucket + "/" + filePath
            );

            System.out.println("SIGNING REQUEST URI: " + requestUri);

            Map<?, ?> response = restClient.post()
                    .uri(requestUri)
                    .header("apikey", serviceRoleKey)
                    .header("Authorization", "Bearer " + serviceRoleKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("expiresIn", 3600))
                    .retrieve()
                    .body(Map.class);

            System.out.println("SUPABASE SIGNED RESPONSE: " + response);

            if (response == null || response.get("signedURL") == null) {
                System.out.println("SIGNED URL IS MISSING");
                throw new IllegalStateException(
                        "Could not generate profile photo URL."
                );
            }

            String signedUrl = response.get("signedURL").toString();

            System.out.println("SUPABASE SIGNED URL: " + signedUrl);

            if (signedUrl.startsWith("http://")
                    || signedUrl.startsWith("https://")) {
                return signedUrl;
            }

            String finalUrl = supabaseUrl + "/storage/v1"
                    + (signedUrl.startsWith("/") ? signedUrl : "/" + signedUrl);

            System.out.println("FINAL PROFILE PHOTO URL: " + finalUrl);

            return finalUrl;

        } catch (Exception e) {
            System.out.println("SIGNED URL ERROR: " + e.getMessage());
            e.printStackTrace();

            throw new IllegalStateException(
                    "Failed to generate profile photo URL: "
                            + e.getMessage(), e
            );
        }
    }

    // Generate temporary URL for a private student submission file
public String createStudentSubmissionSignedUrl(String filePath) {

    if (filePath == null || filePath.isBlank()) {
        throw new IllegalArgumentException("Student submission file path is empty.");
    }

    try {
        String encodedPath = java.util.Arrays.stream(filePath.split("/"))
                .map(segment -> {
                    try {
                        return java.net.URLEncoder.encode(
                                segment,
                                java.nio.charset.StandardCharsets.UTF_8
                        ).replace("+", "%20");
                    } catch (Exception e) {
                        throw new RuntimeException(e);
                    }
                })
                .collect(java.util.stream.Collectors.joining("/"));

        String requestUrl = supabaseUrl
                + "/storage/v1/object/sign/"
                + bucket + "/" + encodedPath;

        Map<?, ?> response = restClient.post()
                .uri(requestUrl)
                .header("apikey", serviceRoleKey)
                .header("Authorization", "Bearer " + serviceRoleKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("expiresIn", 3600))
                .retrieve()
                .body(Map.class);

        System.out.println("STUDENT FILE PATH: " + filePath);
        System.out.println("STUDENT SIGNED RESPONSE: " + response);

        if (response == null || response.get("signedURL") == null) {
            throw new IllegalStateException("Supabase did not return a signed URL.");
        }

        String signedUrl = response.get("signedURL").toString();

        if (signedUrl.startsWith("http://") ||
                signedUrl.startsWith("https://")) {
            return signedUrl;
        }

        return supabaseUrl + "/storage/v1"
                + (signedUrl.startsWith("/") ? signedUrl : "/" + signedUrl);

    } catch (Exception e) {
        System.out.println("STUDENT SIGNED URL ERROR: " + e.getMessage());
        throw new IllegalStateException(
                "Failed to generate student submission URL: " + e.getMessage(),
                e
        );
    }
}

}
