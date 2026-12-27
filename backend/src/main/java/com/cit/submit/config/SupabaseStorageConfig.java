
package com.cit.submit.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class SupabaseStorageConfig {

    @Value("${supabase.storage.url}")
    private String supabaseUrl;

    @Bean
    public RestClient supabaseStorageRestClient() {
        return RestClient.builder()
                .baseUrl(supabaseUrl + "/storage/v1")
                .build();
    }
}
