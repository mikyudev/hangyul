package com.ssafy.k14f207.backend.auth.security.oauth2.user;


import com.ssafy.k14f207.backend.global.exception.OAuth2AuthenticationProcessingException;
import com.ssafy.k14f207.backend.user.entity.AuthProvider;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

public class OAuth2UserInfoFactory {

    public static OAuth2UserInfo getOAuth2UserInfo(OAuth2UserRequest oAuth2UserRequest, Map<String, Object> attributes) {
        String registrationId = oAuth2UserRequest.getClientRegistration().getRegistrationId();

       if (registrationId.equalsIgnoreCase(AuthProvider.kakao.toString())) {
            return makeKakaoUserInfo(attributes);
        }
        else {
            throw new OAuth2AuthenticationProcessingException("Sorry! Login with " + registrationId + " is not supported yet.");
        }
    }



    public static OAuth2UserInfo makeKakaoUserInfo(Map<String, Object> attributes){
        Map<String, Object> kakaoUserInfo = new HashMap<>();
        kakaoUserInfo.put("id", String.valueOf(attributes.get("id")));

        LinkedHashMap<String, Object> properties = (LinkedHashMap<String, Object>) attributes.get("properties");
        if (properties != null) {
            kakaoUserInfo.put("nickname", properties.get("nickname"));
            kakaoUserInfo.put("picture", properties.get("profile_image"));
        }

        LinkedHashMap<String, Object> kakaoAccount = (LinkedHashMap<String, Object>) attributes.get("kakao_account");
        if (kakaoAccount != null) {
            kakaoUserInfo.put("email", kakaoAccount.get("email"));
            kakaoUserInfo.put("name", kakaoAccount.get("name"));
            kakaoUserInfo.put("birthday", kakaoAccount.get("birthday"));
            kakaoUserInfo.put("birthyear", kakaoAccount.get("birthyear"));
        }

        return new KakaoOAuth2UserInfo(kakaoUserInfo);
    }


}
