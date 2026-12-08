
import { niceDate } from '../store.js';

import {
    renderHeader,
    renderFooter,
    icon,
    safe
} from '../ui.js';

// ==========================================
// 1. 공통 헤더와 푸터
// ==========================================

renderHeader('mypage');
renderFooter();


// ==========================================
// 2. 공연장 이름
// ==========================================

const VENUE_NAMES = {
    CHAPEL: '효암채플',
    AUDITORIUM: '오석관 대강당',
    OTHER: '기타 장소'
};


// ==========================================
// 3. 내 예매 내역 조회
// ==========================================

async function renderReservations() {

    const list = document.querySelector('#reservation-list');

    if (!list) {
        return;
    }

    list.innerHTML =
        '<div class="empty-box">예매 내역을 불러오는 중...</div>';

    let items;

    try {

        const response = await fetch('/api/reservations/me', {
            method: 'GET',
            credentials: 'same-origin',
            headers: {
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(
                `예매 내역을 불러오지 못했습니다. (${response.status})`
            );
        }

        items = await response.json();

    } catch (error) {

        list.innerHTML = `
            <div class="empty-box">
                ${safe(error.message)}
            </div>
        `;

        return;
    }

    // 예매 내역이 없는 경우
    if (!items.length) {

        list.innerHTML = `
            <div class="empty-box">
                아직 예매한 공연이 없습니다.
            </div>
        `;

        return;
    }

    // 예매 목록 출력
    list.innerHTML = items.map(reservation => {

        const [date, time] = reservation.startAt.split('T');

        const cancelled =
            reservation.status === 'CANCELLED';

        const venueName =
            VENUE_NAMES[reservation.venue]
            || reservation.venue;

        return `
            <article class="panel reservation-card">

                <div class="reservation-main">

                    <h3>
                        ${safe(reservation.performanceTitle)}
                    </h3>

                    <div class="reservation-meta">
                        ${icon('calendar', 16)}

                        ${niceDate(date)}

                        · ${reservation.sessionNo}공
                        ${safe(time.slice(0, 5))}
                    </div>

                    <div class="reservation-meta">
                        ${icon('pin', 16)}

                        한동대학교
                        ${safe(venueName)}

                        · ${safe(reservation.clubName)}
                    </div>

                    <div class="reservation-meta">
                        ${icon('chair', 16)}

                        ${reservation.seatCodes.map(safe).join(', ')}

                        (${reservation.seatCodes.length}석)

                        · ${Number(reservation.amount).toLocaleString('ko-KR')}원
                    </div>

                </div>

                <div class="reservation-actions">

                    <span class="status ${
            cancelled ? 'cancelled' : 'confirmed'
        }">

                        ${
            cancelled
                ? '예매 취소'
                : '예매 완료'
        }

                    </span>

                </div>

            </article>
        `;

    }).join('');
}


// ==========================================
// 4. 실행
// ==========================================

renderReservations();
