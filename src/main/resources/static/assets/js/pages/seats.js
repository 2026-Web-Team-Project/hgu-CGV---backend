import {
    getPerformance,
    getVenue,
    locateSession,
    niceDate,
    getUser,
    saveConfirmedReservation
} from '../store.js';
import {
    params,
    renderHeader,
    renderFooter,
    renderSeatMap,
    icon,
    safe,
    toast,
    go
} from '../ui.js';

renderHeader();
renderFooter();
const MAX_SEATS = 6;
const tossClientKey = document.querySelector('meta[name="toss-client-key"]')?.content || '';
const q = params();
const id = q.get('id') || 'echo', p = getPerformance(id),
    sessionId = q.get('session') || p?.dates?.[0]?.sessions?.[0]?.id, slot = locateSession(p, sessionId),
    root = document.querySelector('#seats-content');
const won = n => Number(n) ? Number(n).toLocaleString('ko-KR') + '원' : '무료';
const seatsUrl = () => `seats.html?id=${encodeURIComponent(id)}&session=${encodeURIComponent(sessionId)}`;

// ---------- 서버 API ----------
// 에러 응답은 { code, message } 형태라서 message 를 그대로 Error 로 던진다.
async function api(url, options = {}) {
    const res = await fetch(url, {headers: {'Content-Type': 'application/json'}, credentials: 'same-origin', ...options});
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = null; }
    if (!res.ok) {
        const err = new Error(body?.message || `요청에 실패했습니다. (${res.status})`);
        err.code = body?.code;
        throw err;
    }
    return body;
}
const post = (url, data) => api(url, {method: 'POST', body: data === undefined ? undefined : JSON.stringify(data)});

// Toss 결제창을 다녀와도 예매 정보(좌석 번호 등)를 보여 주려고 sessionStorage 에 잠시 저장
const PENDING_KEY = 'clubbox_pending_payment';
const savePending = info => { try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(info)); } catch { /* 무시 */ } };
const loadPending = orderId => {
    try {
        const info = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null');
        return info && info.orderId === orderId ? info : null;
    } catch { return null; }
};
const clearPending = () => { try { sessionStorage.removeItem(PENDING_KEY); } catch { /* 무시 */ } };

if (!p || !slot) root.innerHTML = '<div class="empty-box">공연 회차를 찾을 수 없습니다. <a href="index.html">공연 목록으로</a></div>';
else if (q.get('payment') === 'success') showSuccess();
else if (q.get('payment') === 'fail') showFail();
else init();

function resultBox(title, body, actions) {
    root.innerHTML = `<div class="panel" style="max-width:560px;margin:30px auto;padding:34px;text-align:center"><h1 style="color:var(--navy)">${title}</h1>${body}<div class="modal-actions" style="justify-content:center;margin-top:24px">${actions}</div></div>`;
}

// ---------- 결제 성공: 서버에 승인 요청 ----------
async function showSuccess() {
    const paymentKey = q.get('paymentKey'), orderId = q.get('orderId'), amount = q.get('amount');
    resultBox('결제 승인 중...', '<p class="muted">잠시만 기다려 주세요. 창을 닫지 마세요.</p>', '');
    try {
        if (!paymentKey || !orderId || !amount) throw new Error('결제 정보가 올바르지 않습니다.');
        const result = await post('/api/payments/confirm', {paymentKey, orderId, amount: Number(amount)});
        const info = loadPending(orderId);
        clearPending();

        const user = getUser();
        if (user) {
            saveConfirmedReservation({
                performanceId: id, sessionId, seats: info?.seats ?? [], userId: user.id,
                orderId: result.orderId, amount: result.amount
            });
        }
        resultBox(`${icon('ticket', 26)} 예매가 완료되었습니다`,
            `<div class="checkout-item"><span>공연명</span><strong>${safe(p.title)}</strong></div>
             <div class="checkout-item"><span>날짜 / 회차</span><strong>${niceDate(slot.date)} · ${safe(slot.session.label)} ${safe(slot.session.time)}</strong></div>
             ${info ? `<div class="checkout-item"><span>좌석</span><strong>${safe(info.seats.join(', '))}</strong></div>` : ''}
             <div class="checkout-item"><span>결제 금액</span><strong>${won(result.amount)}</strong></div>
             <div class="checkout-item"><span>주문번호</span><strong class="small-caption">${safe(result.orderId)}</strong></div>
             <p class="text-note">Toss 테스트 결제라 실제 돈은 나가지 않았습니다.</p>`,
            `<a class="btn btn-outline" href="index.html">공연 목록</a><a class="btn btn-primary" href="${seatsUrl()}">좌석 화면으로</a>`);
    } catch (err) {
        resultBox('결제 승인에 실패했습니다',
            `<p class="text-red">${safe(err.message)}</p><p class="muted">결제는 취소되었고 좌석은 반납되었습니다. 다시 시도해 주세요.</p>`,
            `<a class="btn btn-primary" href="${seatsUrl()}">좌석 다시 선택</a>`);
    }
}

// ---------- 결제 실패/취소: 좌석 반납 ----------
async function showFail() {
    const orderId = q.get('orderId'), code = q.get('code'), message = q.get('message');
    clearPending();
    if (orderId) {
        try { await post(`/api/payments/${encodeURIComponent(orderId)}/fail`); } catch { /* 10분 뒤 자동 만료 */ }
    }
    resultBox('결제가 완료되지 않았습니다',
        `<p class="text-red">${safe(message || '결제가 취소되었습니다.')}</p>${code ? `<p class="small-caption">오류 코드: ${safe(code)}</p>` : ''}<p class="muted">선택했던 좌석은 반납되었습니다.</p>`,
        `<a class="btn btn-primary" href="${seatsUrl()}">좌석 다시 선택</a>`);
}

// ---------- 좌석 선택 화면 ----------
async function init() {
    const venue = getVenue(p.venueId);
    root.innerHTML = `<div class="panel selected-event"><img src="${safe(p.image)}" alt="${safe(p.title)} 포스터"><div><span class="pill">${safe(slot.session.label)}</span><h1>${safe(p.title)}</h1><div class="muted">${safe(p.clubName)} · 한동대학교 ${safe(venue.name)}</div></div><div class="event-side-meta"><div><div class="muted">공연일</div><b>${niceDate(slot.date)}</b></div><div><div class="muted">회차 / 시간</div><b>${safe(slot.session.label)} · ${safe(slot.session.time)}</b></div></div></div>
 <div class="seats-layout"><section class="panel seat-panel"><div class="panel-head"><h2>${icon('chair', 22)} 좌석 선택</h2><div class="legend"><span class="legend-item"><i class="legend-box"></i>선택 가능</span><span class="legend-item"><i class="legend-box selected"></i>선택한 좌석</span><span class="legend-item"><i class="legend-box unavailable"></i>선택 불가 / 예약됨</span></div></div><div id="seat-map"><p class="muted" style="text-align:center">좌석 정보를 불러오는 중...</p></div><p class="small-caption" id="remaining-count" style="text-align:right;margin:14px 0 0"></p></section>
 <aside class="panel checkout-panel"><h2>예매 정보</h2><div class="checkout-item"><span>공연명</span><strong>${safe(p.title)}</strong></div><div class="checkout-item"><span>날짜 / 회차</span><strong>${niceDate(slot.date)}<br>${safe(slot.session.label)} · ${safe(slot.session.time)}</strong></div><div class="checkout-item"><span>선택 좌석</span><div class="seat-tags" id="chosen-seats"><span class="muted">선택한 좌석이 없습니다.</span></div></div><div class="checkout-item"><span>선택 좌석 수</span><strong id="seat-count">0석</strong></div><div class="checkout-item"><span>1석 금액</span><strong id="unit-price">-</strong></div><div class="checkout-total"><span>결제 금액</span><strong id="booking-total">0원</strong></div><button class="btn btn-primary btn-block" id="book-btn" disabled>${icon('ticket', 19)} 결제하기</button><p class="text-note">원하는 좌석을 직접 선택하세요. 최대 ${MAX_SEATS}석까지 가능합니다.<br>결제하기를 누르면 좌석이 10분 동안 확보되고 Toss 테스트 결제창이 열립니다.<br>테스트 결제라 실제 돈은 나가지 않습니다.</p></aside></div>
 <div class="modal-backdrop" id="pay-modal" style="display:none"><div class="confirm-modal" style="width:min(560px,100%);max-height:calc(100vh - 40px);overflow:auto"><h2>결제하기</h2><p id="pay-summary"></p><div id="payment-method"></div><div id="agreement"></div><div class="modal-actions"><button class="btn btn-outline" id="pay-cancel">취소</button><button class="btn btn-primary" id="pay-submit" disabled>결제 요청</button></div></div></div>`;

    const map = document.querySelector('#seat-map'), chosen = document.querySelector('#chosen-seats'),
        count = document.querySelector('#seat-count'), btn = document.querySelector('#book-btn');

    // DB 회차 찾기 (공연 화면이 localStorage 데모라서 공연명 + 시작 시각으로 연결)
    let dbSession;
    try {
        dbSession = await api(`/api/sessions/lookup?title=${encodeURIComponent(p.title)}&startAt=${encodeURIComponent(`${slot.date}T${slot.session.time}`)}`);
    } catch (err) {
        map.innerHTML = `<div class="empty-box">이 회차는 서버(DB)에 등록되어 있지 않아 예매할 수 없습니다.<br><span class="small-caption">${safe(err.message)}</span></div>`;
        return;
    }
    document.querySelector('#unit-price').textContent = won(dbSession.price);

    let seats = [], selected = [];

    async function loadSeats() {
        try {
            seats = await api(`/api/sessions/${dbSession.sessionId}/seats`);
        } catch (err) {
            toast(err.message, 'error');
        }
        draw();
    }

    function draw() {
        const free = new Set(seats.filter(s => s.status === 'AVAILABLE').map(s => s.seatCode));
        selected = selected.filter(s => free.has(s));
        renderSeatMap(map, {
            venueId: p.venueId,
            blocked: seats.filter(s => s.status === 'BLOCKED').map(s => s.seatCode),
            booked: seats.filter(s => s.status === 'HELD' || s.status === 'RESERVED').map(s => s.seatCode),
            selected,
            onSeatClick(seat) {
                if (!free.has(seat)) return;
                if (selected.includes(seat)) selected = selected.filter(s => s !== seat);
                else if (selected.length >= MAX_SEATS) {
                    toast(`한 번에 최대 ${MAX_SEATS}석까지만 선택할 수 있어요.`, 'error');
                    return;
                } else selected = [...selected, seat];
                draw();
            }
        });
        chosen.innerHTML = selected.length ? selected.map(s => `<span class="seat-tag">${safe(s)} <button data-remove="${safe(s)}" aria-label="${safe(s)} 좌석 선택 해제">×</button></span>`).join('') : '<span class="muted">선택한 좌석이 없습니다.</span>';
        chosen.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
            selected = selected.filter(s => s !== b.dataset.remove);
            draw();
        }));
        count.textContent = `${selected.length}석`;
        btn.disabled = selected.length === 0;
        document.querySelector('#booking-total').textContent = won(selected.length * dbSession.price);
        document.querySelector('#remaining-count').textContent = `남은 좌석 ${free.size}석`;
    }

    await loadSeats();

    // ---------- Toss 결제위젯 ----------
    const modal = document.querySelector('#pay-modal'), submit = document.querySelector('#pay-submit');
    let widgets = null, rendered = false, current = null;

    async function openPayment(reservation) {
        if (!tossClientKey) throw new Error('Toss 클라이언트 키(TOSS_CLIENT_KEY)가 서버에 설정되지 않았습니다.');
        if (typeof TossPayments !== 'function') throw new Error('Toss 결제 스크립트를 불러오지 못했습니다.');
        current = reservation;
        document.querySelector('#pay-summary').textContent =
            `${p.title} · ${reservation.seatCodes.join(', ')} · ${won(reservation.amount)} (좌석은 10분 동안 확보됩니다)`;
        modal.style.display = "";
        submit.disabled = true;
        if (!widgets) widgets = TossPayments(tossClientKey).widgets({customerKey: TossPayments.ANONYMOUS});
        await widgets.setAmount({currency: 'KRW', value: reservation.amount});
        // 결제수단·약관 UI 는 한 번만 렌더하고, 다시 열 때는 금액만 바꾼다.
        if (!rendered) {
            await Promise.all([
                widgets.renderPaymentMethods({selector: '#payment-method', variantKey: 'DEFAULT'}),
                widgets.renderAgreement({selector: '#agreement', variantKey: 'AGREEMENT'})
            ]);
            rendered = true;
        }
        submit.disabled = false;
    }

    // 결제창을 닫으면 잡아 둔 좌석을 바로 반납
    async function closePayment() {
        modal.style.display = "none";
        if (current?.orderId) {
            try { await post(`/api/payments/${encodeURIComponent(current.orderId)}/fail`); } catch { /* 10분 뒤 자동 만료 */ }
        }
        current = null;
        clearPending();
        await loadSeats();
    }

    document.querySelector('#pay-cancel').addEventListener('click', closePayment);

    submit.addEventListener('click', async () => {
        if (!current) return;
        submit.disabled = true;
        try {
            const base = `${location.origin}/${seatsUrl()}`;
            await widgets.requestPayment({
                orderId: current.orderId,
                orderName: `${p.title} ${slot.session.label} ${current.seatCodes.length}석`.slice(0, 100),
                successUrl: `${base}&payment=success`,
                failUrl: `${base}&payment=fail`,
                customerName: getUser()?.name
            });
        } catch (err) {
            // 사용자가 결제창을 닫은 경우 등. 위젯은 그대로 두고 다시 시도하거나 취소할 수 있게 한다.
            toast(err?.message || '결제가 취소되었습니다.', 'error');
            submit.disabled = false;
        }
    });

    btn.addEventListener('click', async () => {
        if (!selected.length) return;
        if (!getUser()) {
            go(`login.html?next=${encodeURIComponent(seatsUrl())}`);
            return;
        }
        const seatCodes = [...selected];
        const seatIds = seatCodes.map(code => seats.find(s => s.seatCode === code)?.seatId).filter(Boolean);
        btn.disabled = true;
        try {
            const reservation = await post('/api/reservations', {sessionId: dbSession.sessionId, seatIds});
            reservation.seatCodes = seatCodes;
            if (!reservation.orderId) {
                // 무료 공연: 결제 없이 바로 확정
                // 서버가 orderId 없이 응답했다 = Payment 를 만들지 않고 예약을 바로 CONFIRMED 로 확정했다는 뜻
                // (ReservationResponse.withoutPayment). 결제창 단계가 없으므로 여기서 바로 마이페이지용 기록을 남긴다.
                // orderId 를 넘기지 않으므로 마이페이지 취소 시 서버 환불 호출 없이 화면에서만 취소된다.
                saveConfirmedReservation({performanceId: id, sessionId, seats: seatCodes, userId: getUser().id, amount: 0});
                toast(`예매가 완료되었습니다. (${seatCodes.join(', ')})`);
                selected = [];
                await loadSeats();
                return;
            }
            savePending({orderId: reservation.orderId, seats: seatCodes});
            await openPayment(reservation);
        } catch (err) {
            toast(err.message, 'error');
            if (current) await closePayment();
            else await loadSeats();
        } finally {
            btn.disabled = selected.length === 0;
        }
    });
}
