package org.webteam.hgucgv.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.webteam.hgucgv.user.security.SchoolOidcUserService;

// 이 클래스가 Spring의 설정 정보를 담고 있다는 것을 알려주는 어노테이션
@Configuration
public class SecurityConfig {

    @Bean
    //메서드가 반환하는 객체를 Spring이 관리하도록 등록하는 것
    // Google 로그인에 성공하면 Spring Security가 Authentication을 생성하고 SecurityContext에 보관
    /*
    HttpSecurity는 보안 규칙을 만드는 도구이고, SecurityFilterChain은 그 규칙을 바탕으로 만들어진 결과
    authorizeHttpRequests() : HTTP 요청별 접근 권한을 설정하는 메서드
    auth -> auth : auth라는 설정 객체를 받아서, 그 객체를 이용해 URL별 접근 규칙을 작성하겠다.
     */
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SchoolOidcUserService schoolOidcUserService
    ) throws Exception {
        http.authorizeHttpRequests(auth->auth
                /*누구나 접근 가능한 URL*/
                        .requestMatchers(
                                "/",
                                "/error",
                                "/assets/**",
                                "/css/**",
                                "/js/**",
                                "/images/**",
                                "/favicon.ico"
                        ).permitAll()
                /*관리자만 접근할 수 있는 URL + ClubAdmin을 통한 권한 검사가 추가로 필요하다는 주석 작성*/
                /*나머지 URL은 로그인이 필요*/
                        .anyRequest().authenticated()
                /*Google OAuth2/OIDC 로그인을 기본 설정으로 활성화*/
        ).oauth2Login(oauth2 -> oauth2
                .userInfoEndpoint(userInfo -> userInfo
                        .oidcUserService(schoolOidcUserService)
                )
        );

        // HttpSecurity에 작성한 보안 규칙을 바탕으로 실제 SecurityFilterChain 객체를 생성해서 반환
        return http.build();
    }
}
