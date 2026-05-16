package com.ssafy.k14f207.backend.auth.security;

import com.ssafy.k14f207.backend.global.exception.ResourceNotFoundException;
import com.ssafy.k14f207.backend.user.entity.AuthProvider;
import com.ssafy.k14f207.backend.user.entity.User;
import com.ssafy.k14f207.backend.user.entity.UserType;
import com.ssafy.k14f207.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    @Transactional
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new UsernameNotFoundException("User not found with email : " + email)
        );

        // 소프트 삭제된 계정은 로그인 불가 (@Where로 자동 필터링되지만 의도를 명시)
        if (user.getDeletedAt() != null) {
            throw new UsernameNotFoundException("User not found with email : " + email);
        }

        // 카카오 가입자는 비밀번호 로그인 경로로 진입 불가
        if (user.getProvider() != AuthProvider.local) {
            throw new UsernameNotFoundException("User not found with email : " + email);
        }

        validateUserType(user.getUserType(), "email", email);

        return UserPrincipal.create(user);
    }

    @Transactional
    public UserDetails loadUserById(Long id) {
        User user = userRepository.findById(id).orElseThrow(
            () -> new ResourceNotFoundException("User", "id", id)
        );

        validateUserType(user.getUserType(), "id", id);

        return UserPrincipal.create(user);
    }

    private void validateUserType(UserType userType, String field, Object value) {
        if (userType == null) {
            throw new UsernameNotFoundException("User type is missing with " + field + " : " + value);
        }
    }
}
