package org.webteam.hgucgv.user.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AuthController {
    /*
    Authentication 객체를 직접 생성하지 않았음에도 사용할 수 있는 이유 : Spring Security가 현재 로그인한 사용자의 인증 정보를 가지고 있기 때문
    1. google 로그인
    2. Authentication 생성
    3. SecurityContext에 보관
    4. Session을 통해 로그인 상태 유지
    5. GET /auth/me 요청
    6. Spring이 Authentication 전달
     */
    @GetMapping("/auth/me")
    public String getUserGoogleSub(Authentication authentication){
        return authentication.getName(); // 일반적으로 Google 계정의 고유 식별자 sub를 반환
    }

}