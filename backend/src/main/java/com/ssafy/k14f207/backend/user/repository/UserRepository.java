package com.ssafy.k14f207.backend.user.repository;

import com.ssafy.k14f207.backend.user.entity.AuthProvider;
import com.ssafy.k14f207.backend.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;


@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    // 로그인 시 필요
    Optional<User> findByEmail(String email);

    Optional<User> findByProviderAndProviderId(AuthProvider provider, String providerId);

    Boolean existsByEmail(String email);

    // 닉네임 중복 체크 등에 사용
    Boolean existsByNickname(String nickname);

    @Transactional
    @Modifying
    @Query(
            value = "UPDATE users SET deleted_at = NULL WHERE provider = :provider AND provider_id = :providerId",
            nativeQuery = true
    )
    int restoreUser(@Param("provider") String provider, @Param("providerId") String providerId);

}
