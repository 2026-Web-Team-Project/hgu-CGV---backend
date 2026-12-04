package org.webteam.hgucgv.controller;
// 본인의 실제 package 이름으로 변경

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.webteam.hgucgv.club.dto.ClubResponse;
import org.webteam.hgucgv.club.service.ClubService;
import org.webteam.hgucgv.user.dto.UserResponse;
import org.webteam.hgucgv.user.service.UserService;

import java.util.List;

@Controller
public class PageController {

    // Toss 결제위젯 클라이언트 키 (test_gck_...). 환경변수 TOSS_CLIENT_KEY 로 받는다.
    private final String tossClientKey;
    private final UserService userService;
    private final ClubService clubService;

    public PageController(
            @Value("${toss.client-key:}") String tossClientKey,
            UserService userService,
            ClubService clubService) {
        this.tossClientKey = tossClientKey;
        this.userService = userService;
        this.clubService = clubService;
    }

    // 메인 화면
    @GetMapping({"/", "/index.html"})
    public String home() {
        return "index";
    }

    // 공연 상세
    @GetMapping("/performance.html")
    public String performance() {
        return "performance";
    }

    // 좌석 선택 + Toss 결제위젯
    // Toss 결제 성공(successUrl)/실패(failUrl)도 이 화면으로 돌아와서 결과를 보여 준다. (?payment=success|fail)
    @GetMapping("/seats.html")
    public String seats(Model model) {
        model.addAttribute("tossClientKey", tossClientKey);
        return "seats";
    }

    // 로그인 및 회원가입 진입
    @GetMapping("/login.html")
    public String login() {
        return "login";
    }

    // 마이페이지
    @GetMapping("/mypage.html")
    public String mypage(@AuthenticationPrincipal OidcUser oidcUser, Model model)
    {
        String googleSub = oidcUser.getSubject();
        UserResponse user = userService.getMyInfo(googleSub);
        if (user.studentId() == null) {
            return "redirect:/profile-setup.html";
        }
        model.addAttribute("user", user);
        return "mypage";
    }

    // 관리자 페이지
    @GetMapping("/admin.html")
    public String admin() {
        return "admin";
    }

    /*
     * 토스 결제창 단독 테스트 페이지 (templates/paymenttest.html)
     *
     * 목적: 예매·좌석 로직과 상관없이 "Toss 결제위젯이 뜨고, 결제 인증 후 돌아오는지" 만 확인하는 개발용 화면.
     *
     * 동작 순서
     *  1) 이 메서드가 환경변수 TOSS_CLIENT_KEY(test_gck_...) 값을 Model 에 "tossClientKey" 로 담는다.
     *  2) Thymeleaf 가 paymenttest.html 의 <script th:inline="javascript"> 안에 그 값을 JS 문자열로 넣어 준다.
     *     (클라이언트 키는 브라우저에 공개되는 키라서 화면에 내려도 안전. 시크릿 키는 절대 내려보내지 않는다)
     *  3) 사용자가 결제하면 Toss 가 successUrl / failUrl 로 돌려보내는데,
     *     둘 다 같은 주소(/paymenttest.html?payment=success|fail)라서 이 메서드가 다시 호출되고,
     *     화면의 JS 가 쿼리 파라미터 payment 값을 보고 성공/실패 화면을 골라 보여 준다.
     *
     * 주의: 테스트용 임시 orderId(TEST-...)를 쓰므로 DB 에는 주문이 없다.
     *       그래서 성공 화면에서 "결제 승인 요청" 을 누르면 서버가 "존재하지 않는 주문" 으로 거절하는 것이 정상.
     *       실제 예매 승인 흐름은 seats.html 에서 테스트한다.
     */
    @GetMapping("/paymenttest.html")
    public String paymentTest(Model model) {
        model.addAttribute("tossClientKey", tossClientKey);
        return "paymenttest";
    }

    @GetMapping("/logout-confirm")
    public String logoutConfirm() {
        return "logout-confirm";
    }

    @GetMapping("/profile-setup.html")
    public String profileSetupPage(Model model) {
        List<ClubResponse> clubs = clubService.findAllClub();

        model.addAttribute("clubs", clubs);

        return "profile-setup";
    }

    /*
    로그인 성공 시 defaultSuccessUrl로부터 요청을 받는다.
    @AuthenticationPrincipal을 통해 security가 loadUser로 받은 oidcUser을 이용
     */
    @GetMapping("/auth/entry")
    public String authEntry(@AuthenticationPrincipal OidcUser oidcUser){
        String googleSub = oidcUser.getSubject();
        UserResponse user = userService.getMyInfo(googleSub);

        if(user.studentId() == null){
            return "redirect:/profile-setup.html";
        }

        return "redirect:/mypage.html";
    }
}