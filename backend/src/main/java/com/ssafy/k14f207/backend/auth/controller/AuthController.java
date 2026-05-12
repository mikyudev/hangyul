package com.ssafy.k14f207.backend.auth.controller;


import com.ssafy.k14f207.backend.auth.dto.LoginRequest;
import com.ssafy.k14f207.backend.auth.dto.TokenResponse;
import com.ssafy.k14f207.backend.auth.service.AuthService;
import com.ssafy.k14f207.backend.auth.util.CookieUtils;
import com.ssafy.k14f207.backend.auth.util.TokenCookieManager;
import com.ssafy.k14f207.backend.global.config.AppProperties;
import com.ssafy.k14f207.backend.global.exception.UnauthorizedException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final TokenCookieManager tokenCookieManager;
    private final AppProperties appProperties;


    // 일반 로그인 (시설 직원). 운영자가 SQL INSERT로 발급한 계정만 사용 가능
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest loginRequest, HttpServletResponse response) {
        authService.login(loginRequest, response);
        return ResponseEntity.ok().body("로그인 성공");
    }


    // 소셜 로그인 유저라도 Access Token(30분)이 만료되면 프런트엔드가 이 API를 호출해서 연명 치료를 해야함
    @PostMapping("/reissue")
    public ResponseEntity<?> reissue(HttpServletRequest request, HttpServletResponse response) {
        // 쿠키에서 refresh_token 꺼내기
        String refreshToken = CookieUtils.getCookie(request, "refresh_token")
                .map(Cookie::getValue)
                .orElse(null);

        TokenResponse tokenResponse;
        try {
            tokenResponse = authService.reissue(refreshToken);
        } catch (UnauthorizedException ex) {
            // stale/invalid 토큰으로 인한 재발급 실패 시 access/refresh 쿠키를 모두 만료시킨다.
            // 다음 요청부터는 깨끗한 상태로 OAuth 재진입이 가능하다.
            tokenCookieManager.deleteTokenCookies(response);
            throw ex;
        }

        // 쿠키 시간 설정
        long accessTokenExpiry = appProperties.getAuth().getTokenExpirationMsec() / 1000;
        long refreshTokenExpiry = 1209600; // 14일

        // 응답 헤더에 쿠키를 Set-Cookie (새로 발급받은 엑세스,리프레시 토큰)
        tokenCookieManager.addTokenCookies(response, tokenResponse.getAccessToken(),
                tokenResponse.getRefreshToken(), accessTokenExpiry, refreshTokenExpiry);

        return ResponseEntity.status(HttpStatus.OK).body("토큰 재발급 완료.");
    }


    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request, HttpServletResponse response) {
        String refreshToken = CookieUtils.getCookie(request, "refresh_token")
                .map(Cookie::getValue)
                .orElse(null);

        authService.logout(refreshToken);

        tokenCookieManager.deleteTokenCookies(response);

        return ResponseEntity.ok().body("로그아웃 성공");
    }

}
