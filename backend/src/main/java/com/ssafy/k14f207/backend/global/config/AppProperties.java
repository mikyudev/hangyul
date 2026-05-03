package com.ssafy.k14f207.backend.global.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

@Getter
@ConfigurationProperties(prefix = "app") // yml의 app 으로 시작하는 설정을 매핑
public class AppProperties {
    private final Auth auth = new Auth();
    private final OAuth2 oauth2 = new OAuth2();
    private final Admin admin = new Admin();

    // Spring @ConfigurationProperties Java Bean 바인딩에서 yml 값 주입을 위해
    // @Setter를 유지한다. 도메인/DTO 영역에서는 @Setter를 사용하지 않는다.
    @Setter
    @Getter
    public static class Auth {
        private String tokenSecret;
        private long tokenExpirationMsec;
    }

    // Spring @ConfigurationProperties Java Bean 바인딩에서 yml 값 주입을 위해
    // @Setter를 유지한다. 도메인/DTO 영역에서는 @Setter를 사용하지 않는다.
    @Setter
    @Getter
    public static final class OAuth2 {
        private List<String> authorizedRedirectUris = new ArrayList<>();
    }

    // Spring @ConfigurationProperties Java Bean 바인딩에서 yml 값 주입을 위해
    // @Setter를 유지한다. 도메인/DTO 영역에서는 @Setter를 사용하지 않는다.
    @Setter
    @Getter
    public static final class Admin {
        private String apiKey;
    }

}
