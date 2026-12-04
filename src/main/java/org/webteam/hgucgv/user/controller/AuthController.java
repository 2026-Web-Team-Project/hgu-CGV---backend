package org.webteam.hgucgv.user.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.webteam.hgucgv.user.dto.UserProfileRequest;
import org.webteam.hgucgv.user.dto.UserResponse;
import org.webteam.hgucgv.user.service.UserService;

import java.net.URI;

@RestController
public class AuthController {

    private final UserService userService;

    // 생성자 주입
    public AuthController(UserService userService) {
        this.userService = userService;
    }

    /*
    Authentication 객체를 직접 생성하지 않았음에도 사용할 수 있는 이유 : Spring Security가 현재 로그인한 사용자의 인증 정보를 가지고 있기 때문
    1. google 로그인
    2. Authentication 생성
    3. SecurityContext에 보관
    4. Session을 통해 로그인 상태 유지
    5. GET /auth/me 요청
    6. Spring이 Authentication 전달
     */
    //OidcUser: Google OIDC 인증을 통해 얻은 사용자의 신원 정보에 접근할 수 있는 객체 / Authentication 정보 중 Principal에 치중
    // @AuthenticationPrincipal - 현재 로그인한 사용자의 Principal(인증된 사용자 정보)을 Controller 메서드에 전달받기 위해 사용
    // Spring Security가 Authentication에서 Principal을 꺼내 메서드에 전달
    @GetMapping("/auth/me")
    public UserResponse getGoogleUserInfo(@AuthenticationPrincipal OidcUser oidcUser) {

        String googleSub = oidcUser.getSubject();

        return userService.getMyInfo(googleSub);
    }

    @PostMapping("/auth/profile")
    public UserResponse completeProfile(
            @AuthenticationPrincipal OidcUser oidcUser,
            @RequestBody UserProfileRequest request
    ){
        String googleSub = oidcUser.getSubject();

        return userService.completeProfile(
                googleSub,
                request.studentId(),
                request.clubId()
        );
    }


    @GetMapping("/auth/entry")
    public ResponseEntity<Void> authEntry(
            @AuthenticationPrincipal OidcUser oidcUser
    ) {
        // 1. 현재 Google 로그인 사용자 식별
        String googleSub = oidcUser.getSubject();

        // 2. DB에서 사용자 정보 조회
        UserResponse user = userService.getMyInfo(googleSub);

        // 3. 학번 등록 여부 확인
        String redirectUrl;

        if (user.studentId() == null) {
            // 추가 정보 미등록 사용자
            redirectUrl = "/profile-setup.html";
        } else {
            // 추가 정보 등록 완료 사용자
            redirectUrl = "/mypage.html";
        }

        // 4. 해당 페이지로 이동
        return ResponseEntity
                .status(HttpStatus.FOUND)
                .location(URI.create(redirectUrl))
                .build();
    }


}