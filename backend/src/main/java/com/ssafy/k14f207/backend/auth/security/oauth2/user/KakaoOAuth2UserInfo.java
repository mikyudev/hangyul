package com.ssafy.k14f207.backend.auth.security.oauth2.user;

import com.ssafy.k14f207.backend.global.common.PhoneNumbers;
import java.util.Map;

public class KakaoOAuth2UserInfo extends OAuth2UserInfo {

    public KakaoOAuth2UserInfo(Map<String, Object> attributes) {
        super(attributes);
    }

    @Override
    public String getId() {
        return (String) attributes.get("id");
    }

    @Override
    public String getName() {
        String name = (String) attributes.get("name");
        if (name != null && !name.isBlank()) {
            return name;
        }
        return (String) attributes.get("nickname");
    }

    @Override
    public String getEmail() {
        return (String) attributes.get("email");
    }

    @Override
    public String getImageUrl() {
        return (String) attributes.get("picture");
    }

    @Override
    public String getPhoneNumber() {
        Object raw = attributes.get("phone_number");
        if (raw == null) {
            return null;
        }
        return PhoneNumbers.normalizeKorean(raw.toString());
    }
}
