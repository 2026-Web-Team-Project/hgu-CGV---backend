package org.webteam.hgucgv.controller;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.webteam.hgucgv.dto.PaymentConfirmRequest;
import org.webteam.hgucgv.dto.ReservationRequest;
import org.webteam.hgucgv.dto.ReservationResponse;
import org.webteam.hgucgv.dto.SeatResponse;
import org.webteam.hgucgv.payment.service.PaymentService;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/*
 * [리뷰] 예매·결제 REST API 컨트롤러.
 * @RestController: 반환값을 HTML 화면이 아니라 JSON 으로 응답한다.
 * 컨트롤러는 요청 받기 + 서비스 호출만 하고, 실제 로직은 PaymentService 에 둔다.
 *
 *   GET  /api/sessions/lookup?title=&startAt=  화면의 공연명+시작 시각 → DB 회차 id, 가격
 *   GET  /api/sessions/{sessionId}/seats       회차 좌석 목록
 *   POST /api/reservations                     예매 생성 (좌석 10분 확보 + orderId 발급)
 *   POST /api/payments/confirm                 Toss 결제 승인
 *   POST /api/payments/{orderId}/fail          결제 실패/중단 → 좌석 반납
 *   POST /api/payments/{orderId}/cancel        결제 취소(환불)
 */
@RestController
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // 공연 화면이 아직 localStorage 데모라서, 공연명 + 시작 시각으로 DB 회차를 찾는 임시 API
    @GetMapping("/api/sessions/lookup")
    public Map<String, Object> lookupSession(@RequestParam String title , @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startAt) {
        return paymentService.lookupSession(title, startAt);
    }

    @GetMapping("/api/sessions/{sessionId}/seats")
    public List<SeatResponse> seats(@PathVariable Long sessionId) {
        return paymentService.getSeats(sessionId);
    }

    /*
     * 예매 생성. body: { "sessionId": 1, "seatIds": [10, 11] }
     * 응답 { reservationId, orderId, amount, status: "PENDING_PAYMENT" } 으로 프론트가 Toss 결제창을 띄운다.
     * 로그인(OAuth)이 붙으면 세션의 "userId" 로 예약하고, 없으면 시연용 게스트로 예약한다.
     */
    @PostMapping("/api/reservations")
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse createReservation(@Valid @RequestBody ReservationRequest request, HttpSession session) {
        Object userId = session.getAttribute("userId");
        return paymentService.createReservation(request, userId instanceof Long id ? id : null);
    }

    /*
     *  결제 승인은  POST /api/payments/confirm
     * body: { "paymentKey": "...", "orderId": "...", "amount": 15000 }
     * @Valid: DTO 의 @NotBlank, @Positive 검사를 먼저 수행 → 값이 비면 400 응답
     */
    @PostMapping("/api/payments/confirm")
    public ReservationResponse confirm(@Valid @RequestBody PaymentConfirmRequest request) {
        return paymentService.confirm(request);
    }

    /*
     * 결제 실패/중단: 사용자가 결제창을 닫거나 Toss 가 failUrl 로 돌려보냈을 때 호출.
     * 결제 대기 주문을 FAILED 로 바꾸고 잡아 둔 좌석을 바로 반납한다.
     */
    @PostMapping("/api/payments/{orderId}/fail")
    public ReservationResponse fail(@PathVariable String orderId) {
        return paymentService.fail(orderId);
    }

    /*
     * 결제 취소 , 환불
     * 취소 사유는 선택값이라 별도 DTO 없이 @RequestParam 으로 받는다.
     */
    @PostMapping("/api/payments/{orderId}/cancel")
    public ReservationResponse cancel(@PathVariable String orderId,
                                      @RequestParam(required = false) String reason) {
        return paymentService.cancel(orderId, reason);
    }
}
