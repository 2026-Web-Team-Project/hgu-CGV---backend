import {loadUser, niceDate} from '../store.js';
import {renderHeader, renderFooter, requireUser, icon, safe, toast, confirmDialog} from '../ui.js';

await loadUser();
const user = requireUser();
if (user) {
    renderHeader('mypage');
    renderFooter();
    document.querySelector('#profile').innerHTML = `
        <section class="panel profile">
            <div class="avatar">${icon('user', 34)}</div>
            <div>
                <h2>${safe(user.name)}</h2>
                <p>${safe(user.schoolEmail)} · 한동대학교</p>
            </div>
        </section>`;

    const clubDescription = document.querySelector(
        '#club-performance-description'
    );

    const clubActions = document.querySelector(
        '#club-performance-actions'
    );

// 사용자에게 등록된 동아리가 있는지 확인
    const hasClub = user.clubId !== null
        && user.clubId !== undefined;

    if (hasClub) {

        // 동아리 소속 사용자
        clubDescription.textContent =
            `${user.clubName || '소속 동아리'}의 공연을 등록하고 관리할 수 있습니다.`;

        clubActions.innerHTML = `
        <a class="btn btn-primary"
           href="admin.html?create=1">
            ${icon('plus', 18)} 공연 등록하기
        </a>

        <a class="btn btn-outline"
           href="admin.html">
            공연 관리
        </a>
    `;

    } else {

        // 동아리에 가입하지 않은 사용자
        clubDescription.textContent =
            '아직 소속 동아리가 등록되지 않았습니다. ' +
            '학번과 동아리를 등록한 후 공연을 개설할 수 있습니다.';

        clubActions.innerHTML = `
        <button class="btn btn-primary"
                type="button" disabled>
            ${icon('plus', 18)} 공연 등록하기
        </button>

        <span class="club-manage-help">
            동아리 등록 기능 구현 예정
        </span>
    `;
    }

    renderReservations();
}

// 서버 VenueType → 화면 표시 이름
const VENUE_NAMES = {CHAPEL: '효암채플', AUDITORIUM: '오석관 대강당', OTHER: '기타 장소'};

// 내 예매 내역: GET /api/reservations/me (예매 완료/취소 건만, 최근 예매 순)
async function renderReservations() {
    const list = document.querySelector('#reservation-list');
    list.innerHTML = '<div class="empty-box">예매 내역을 불러오는 중...</div>';
    let items;
    try {
        const res = await fetch('/api/reservations/me', {
            credentials: 'same-origin',
            headers: {'Accept': 'application/json'}
        });
        if (!res.ok) throw new Error(`예매 내역을 불러오지 못했습니다. (${res.status})`);
        items = await res.json();
    } catch (e) {
        list.innerHTML = `<div class="empty-box">${safe(e.message)}</div>`;
        return;
    }
    if (!items.length) {
        list.innerHTML = '<div class="empty-box">표시할 예매 내역이 없습니다.</div>';
        return;
    }
    list.innerHTML = items.map(r => {
        const [date, time] = r.startAt.split('T');
        const cancelled = r.status === 'CANCELLED';
        return `<article class="panel reservation-card">
            <div class="reservation-main">
                <h3>${safe(r.performanceTitle)}</h3>
                <div class="reservation-meta">${icon('calendar', 16)} ${niceDate(date)} · ${r.sessionNo}공 ${safe(time.slice(0, 5))}</div>
                <div class="reservation-meta">${icon('pin', 16)} 한동대학교 ${safe(VENUE_NAMES[r.venue] || r.venue)} · ${safe(r.clubName)}</div>
                <div class="reservation-meta">${icon('chair', 16)} ${r.seatCodes.map(safe).join(', ')} (${r.seatCodes.length}석) · ${Number(r.amount).toLocaleString('ko-KR')}원</div>
            </div>
            <div class="reservation-actions">
                <span class="status ${cancelled ? 'cancelled' : 'confirmed'}">${cancelled ? '예매 취소' : '예매 완료'}</span>
                ${cancelled ? '' : `<button class="btn btn-outline btn-sm" data-cancel="${r.reservationId}">취소하기</button>`}
            </div>
        </article>`;
    }).join('');

    list.querySelectorAll('[data-cancel]').forEach(btn => btn.addEventListener('click', () => {
        const target = items.find(r => String(r.reservationId) === btn.dataset.cancel);
        const paid = Number(target?.amount) > 0;
        confirmDialog(`이 예매를 취소하시겠습니까?${paid ? ' 결제 금액은 환불됩니다.' : ''} 취소하면 좌석을 다른 사람이 예매할 수 있습니다.`, async () => {
            btn.disabled = true;
            try {
                await cancelReservation(btn.dataset.cancel);
                toast(paid ? '예매가 취소되고 결제가 환불되었습니다.' : '예매가 취소되었습니다.');
                renderReservations();
            } catch (e) {
                btn.disabled = false;
                toast(e.message, 'error');
            }
        }, '예매 취소');
    }));
}

// POST /api/reservations/{id}/cancel — 서버가 본인 예매인지 확인한 뒤 환불 + 좌석 반납
async function cancelReservation(reservationId) {
    const headers = {'Accept': 'application/json'};
    const token = document.querySelector('meta[name="_csrf"]')?.content;
    const header = document.querySelector('meta[name="_csrf_header"]')?.content;
    if (token && header) headers[header] = token;
    const res = await fetch(`/api/reservations/${encodeURIComponent(reservationId)}/cancel`, {
        method: 'POST', credentials: 'same-origin', headers
    });
    if (!res.ok) {
        let message = `예매 취소에 실패했습니다. (${res.status})`;
        try { message = (await res.json()).message || message; } catch { /* JSON 아님 */ }
        throw new Error(message);
    }
}
