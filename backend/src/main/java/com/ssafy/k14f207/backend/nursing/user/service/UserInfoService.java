package com.ssafy.k14f207.backend.nursing.user.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.ResourceNotFoundException;
import com.ssafy.k14f207.backend.nursing.user.dto.UserInfoRequest;
import com.ssafy.k14f207.backend.nursing.user.dto.UserInfoResponse;
import com.ssafy.k14f207.backend.nursing.user.entity.User;
import com.ssafy.k14f207.backend.nursing.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class UserInfoService {

    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public UserInfoResponse getCurrentUser(UserPrincipal userPrincipal) {
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userPrincipal.getId()));

        return UserInfoResponse.from(user);
    }

    // 닉네임 수정
    public UserInfoResponse updateUserProfile(UserPrincipal userPrincipal, UserInfoRequest.updateUserProfile req  ){
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userPrincipal.getId()));

        user.updateUserProfile(req.getNickname() );
        return UserInfoResponse.from(user);
    }

    // 회원 탈퇴
    public void withdraw(UserPrincipal userPrincipal){
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userPrincipal.getId()));

        userRepository.delete(user);
    }
}
