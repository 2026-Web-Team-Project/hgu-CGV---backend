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
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SchoolOidcUserService schoolOidcUserService
    ) throws Exception {

        http.authorizeHttpRequests(auth -> auth
                        // 로그인 전에도 접근 가능한 페이지
                        .requestMatchers(
                                "/",
                                "/index.html",
                                "/login.html",
                                "/error",
                                "/assets/**",
                                "/favicon.ico"
                        ).permitAll()
                        // 나머지 페이지는 로그인 필요
                        .anyRequest().authenticated()
                )
                // Google OAuth2 로그인
                /*
                1. 로그인 클릭 -> login.html로 이동
                2. Google 계정으로 로그인 클릭시 @GetMapping("/oauth2/authorization/google") 요청을 보낸다.
                3. 해당 요청은 Spring Security 가 받는다. .oauth2Login 으로 Spring Security가 OAuth2 로그인 과정을 처리
                4. 로그인 인증 처리

                .loginPage("/login.html") : 로그인 시 해당 페이지로 넘어가고 실패한다면 .failureUrl("/login.html?error") 로 넘어간다.
                .userInfoEndpoint : 구글 로그인 인증후 사용자 정보 처리할 서비스
                .defaultSuccessUrl : 로그인 성공시 갈 주소
                 */
                .oauth2Login(oauth2 -> oauth2
                        .loginPage("/login.html")
                        .failureUrl("/login.html?error")
                        .userInfoEndpoint(userInfo -> userInfo
                                .oidcUserService(schoolOidcUserService)
                        )
                        .defaultSuccessUrl("/auth/entry", true)
                )

                // 로그아웃 설정
                .logout(logout -> logout
                        // 로그아웃 처리 주소
                        .logoutUrl("/logout")
                        // 로그아웃 성공 후 이동할 주소
                        .logoutSuccessUrl("/login.html?logout")
                        .permitAll()
                );

        return http.build();
    }
}
