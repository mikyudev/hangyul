package com.ssafy.k14f207.backend.auth.security.oauth2.user;

import java.time.LocalDate;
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
    public LocalDate getBirthDate() {
        String birthyear = digitsOnly(attributes.get("birthyear"));
        String birthday = digitsOnly(attributes.get("birthday"));
        if (birthyear.length() != 4 || birthday.length() != 4) {
            return null;
        }
        try {
            int year = Integer.parseInt(birthyear);
            int month = Integer.parseInt(birthday.substring(0, 2));
            int day = Integer.parseInt(birthday.substring(2, 4));
            return LocalDate.of(year, month, day);
        } catch (Exception e) {
            return null;
        }
    }

    private String digitsOnly(Object value) {
        if (value == null) {
            return "";
        }
        return value.toString().replaceAll("\\D", "");
    }
}
