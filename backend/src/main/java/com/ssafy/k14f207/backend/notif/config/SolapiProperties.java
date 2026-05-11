package com.ssafy.k14f207.backend.notif.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

// Spring @ConfigurationProperties 바인딩 대상이므로 @Setter 허용 (백엔드 규칙 §3 예외)
@Getter
@Setter
@ConfigurationProperties(prefix = "solapi")
public class SolapiProperties {

    private String apiKey;
    private String apiSecret;
    private String senderPhone;
    private String pfId;
    private String templateId;
    private String endpoint;
    private long connectTimeoutMs;
    private long readTimeoutMs;
    private String templateCode;
    private String guardianPortalBaseUrl;
}
