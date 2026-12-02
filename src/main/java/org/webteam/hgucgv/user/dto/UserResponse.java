package org.webteam.hgucgv.user.dto;

import org.webteam.hgucgv.user.entity.User;

public record UserResponse(Long id, String schoolEmail, String name) {

    public static UserResponse from(User user){
        UserResponse userResponse = new UserResponse(user.getId(),user.getSchoolEmail(),user.getName());
        return userResponse;
    }

}
