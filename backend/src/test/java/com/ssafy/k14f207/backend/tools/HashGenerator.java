package com.ssafy.k14f207.backend.tools;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

// 운영자가 일반 로그인 계정의 비밀번호 BCrypt 해시를 생성하기 위한 일회성 도구.
// 사용법: docs/sql/admin-account-guide.md 참고.
public class HashGenerator {

    public static void main(String[] args) {
        if (args.length == 0) {
            System.err.println("Usage: HashGenerator <plain-password>");
            System.exit(1);
        }
        String raw = args[0];
        String hash = new BCryptPasswordEncoder().encode(raw);
        System.out.println(hash);
    }
}
