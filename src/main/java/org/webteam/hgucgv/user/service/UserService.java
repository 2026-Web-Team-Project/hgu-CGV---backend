package org.webteam.hgucgv.user.service;

import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.webteam.hgucgv.user.dto.UserResponse;
import org.webteam.hgucgv.user.entity.User;
import org.webteam.hgucgv.user.repository.UserRepository;

@Service
public class UserService {
    private final UserRepository userRepository;

    public UserService(UserRepository userRepository){
        this.userRepository = userRepository;
    }

    @Transactional
    public UserResponse registerIfAbsent(String googleSub,
                                         String schoolEmail,
                                         String name){
        User user = userRepository.findByGoogleSub(googleSub)
                .orElseGet(() -> userRepository.save(
                        new User(googleSub,
                                schoolEmail,
                                name)
                ));

        return UserResponse.from(user);
    }
    @Transactional(readOnly = true)
    public UserResponse getMyInfo(String googleSub) {

        User user = userRepository.findByGoogleSub(googleSub)
                .orElseThrow(() -> new IllegalStateException(
                        "등록된 사용자를 찾을 수 없습니다."
                ));

        return UserResponse.from(user);
    }

}
