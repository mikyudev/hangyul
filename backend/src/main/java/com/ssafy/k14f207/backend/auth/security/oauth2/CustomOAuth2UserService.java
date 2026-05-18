package com.ssafy.k14f207.backend.auth.security.oauth2;


import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.auth.security.oauth2.user.OAuth2UserInfo;
import com.ssafy.k14f207.backend.auth.security.oauth2.user.OAuth2UserInfoFactory;
import com.ssafy.k14f207.backend.global.exception.OAuth2AuthenticationProcessingException;
import com.ssafy.k14f207.backend.user.entity.AuthProvider;
import com.ssafy.k14f207.backend.user.entity.User;
import com.ssafy.k14f207.backend.user.entity.UserType;
import com.ssafy.k14f207.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.InternalAuthenticationServiceException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CustomOAuth2UserService extends DefaultOAuth2UserService {

    private final UserRepository userRepository;

    //백엔드 리다이렉션 페이지에서 토큰을 받은 후 리소스에 다시 요청해서 유저 정보를 받아옴
    @Override
    public OAuth2User loadUser(OAuth2UserRequest oAuth2UserRequest) throws OAuth2AuthenticationException {
        OAuth2User oAuth2User = super.loadUser(oAuth2UserRequest);
        try {
            return processOAuth2User(oAuth2UserRequest, oAuth2User);
        } catch (AuthenticationException ex) {
            throw ex;
        } catch (Exception ex) {
            // Throwing an instance of AuthenticationException will trigger the OAuth2AuthenticationFailureHandler
            throw new InternalAuthenticationServiceException(ex.getMessage(), ex.getCause());
        }
    }

    private OAuth2User processOAuth2User(OAuth2UserRequest oAuth2UserRequest, OAuth2User oAuth2User) {
        OAuth2UserInfo oAuth2UserInfo = OAuth2UserInfoFactory.getOAuth2UserInfo(oAuth2UserRequest, oAuth2User.getAttributes());

        if (StringUtils.isEmpty(oAuth2UserInfo.getId())) {
            throw new OAuth2AuthenticationProcessingException("Provider id not found from OAuth2 provider");
        }
        if (StringUtils.isEmpty(oAuth2UserInfo.getName())) {
            throw new OAuth2AuthenticationProcessingException("Name not found from OAuth2 provider");
        }

        AuthProvider provider = AuthProvider.valueOf(oAuth2UserRequest.getClientRegistration().getRegistrationId());
        String providerId = oAuth2UserInfo.getId();

        Optional<User> userOptional = userRepository.findByProviderAndProviderId(provider, providerId);
        User user;
        if (userOptional.isPresent()) {
            user = userOptional.get();
            user = updateExistingUser(user, oAuth2UserInfo);
        } else {
            // (추가) 탈퇴한 유저인지 확인
            user = restoreIfDeleted(provider, providerId);

            if (user != null) {
                // 탈퇴한 유저 복구 후 업데이트
                user = updateExistingUser(user, oAuth2UserInfo);
            } else {
                // 아예 없는 유저 -> 신규 가입
                user = registerNewUser(provider, oAuth2UserInfo);
            }
        }

        return UserPrincipal.create(user, oAuth2User.getAttributes());
    }

    // (추가) 탈퇴한 유저 복구 메서드
    private User restoreIfDeleted(AuthProvider provider, String providerId) {
        int updatedCount = userRepository.restoreUser(provider.name(), providerId);

        if (updatedCount > 0) {
            return userRepository.findByProviderAndProviderId(provider, providerId).orElse(null);
        }
        return null;
    }

    // 빌더패턴으로 수정
    private User registerNewUser(AuthProvider provider, OAuth2UserInfo oAuth2UserInfo) {
        User user = User.builder()
                .provider(provider)
                .providerId(oAuth2UserInfo.getId())
                .name(oAuth2UserInfo.getName())
                .email(nullableText(oAuth2UserInfo.getEmail()))
                .profileImageUrl(oAuth2UserInfo.getImageUrl())
                .userType(UserType.GUARDIAN)
                .phone(oAuth2UserInfo.getPhoneNumber())
                .build();

        return userRepository.save(user);
    }

    private String nullableText(String value) {
        return StringUtils.hasText(value) ? value : null;
    }

    private User updateExistingUser(User existingUser, OAuth2UserInfo oAuth2UserInfo) {
        existingUser.updateOAuth2Profile(
                oAuth2UserInfo.getName(),
                oAuth2UserInfo.getImageUrl(),
                oAuth2UserInfo.getPhoneNumber()
        );
        return userRepository.save(existingUser);
    }

}
