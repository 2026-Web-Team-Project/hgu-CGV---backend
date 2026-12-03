import {loadUser} from '../store.js';
import {renderHeader, renderFooter, requireUser, icon, safe} from '../ui.js';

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

    document.querySelector('#reservation-list').innerHTML =
        '<div class="empty-box">표시할 예매 내역이 없습니다.<p class="small-caption" style="margin:12px 0 0">서버 예매 내역 조회 API를 연결하면 실제 예약이 여기에 표시됩니다.</p></div>';
}
