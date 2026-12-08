
package com.cit.submit.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@Service
public class SupabaseStorageService {

    private final RestClient restClient;

    @Value("${supabase.storage.bucket}")
    private String bucket;

    @Value("${supabase.storage.service-role-key}")
    private String serviceRoleKey;

    public SupabaseStorageService(RestClient supabaseStorageRestClient) {
        this.restClient = supabaseStorageRestClient;
    }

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
                .uri("/object/{bucket}/{path}", bucket, filePath)
                .header("apikey", serviceRoleKey)
                .header("Authorization", "Bearer " + serviceRoleKey)
                .contentType(MediaType.parseMediaType(contentType))
                .body(file.getBytes())
                .retrieve()
                .toBodilessEntity();

        return filePath;
    }
}
