package org.webteam.hgucgv.user.security;

import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class SchoolOidcUserService extends OidcUserService {

    /*
    loadUser() : OIDC 사용자 정보를 불러오는 메서드
    super.loadUser(userRequest) : Spring Security의 기존 사용자 정보 조회 기능 실행
    oidcUser : Google에서 인증한 사용자 정보
    return oidcUser : 검증을 통과한 사용자 정보를 반환
     */
    @Override
    public OidcUser loadUser(OidcUserRequest userRequest)
            throws OAuth2AuthenticationException {

        // 1. Google에서 인증된 사용자 정보 가져오기
        OidcUser oidcUser = super.loadUser(userRequest);

        // 2. 사용자 이메일 및 이메일 인증 여부 확인
        String email = oidcUser.getEmail();
        Boolean emailVerified = oidcUser.getEmailVerified();

        // 3. Google이 검증한 이메일인지 확인
        if (!Boolean.TRUE.equals(emailVerified)) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("email_not_verified"),
                    "인증되지 않은 이메일입니다."
            );
        }

        // 4. 이메일이 존재하는지 확인
        if (email == null || email.isBlank()) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("email_missing"),
                    "이메일 정보를 찾을 수 없습니다."
            );
        }

        // 5. 학교 이메일인지 확인
        String normalizedEmail = email.toLowerCase(Locale.ROOT);

        boolean isSchoolEmail =
                normalizedEmail.endsWith("@handong.ac.kr")
                        || normalizedEmail.endsWith("@handong.edu");

        if (!isSchoolEmail) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("invalid_school_email"),
                    "한동대학교 이메일로만 로그인할 수 있습니다."
            );
        }

        // 6. 검증을 통과한 사용자 정보 반환
        return oidcUser;
    }
}
