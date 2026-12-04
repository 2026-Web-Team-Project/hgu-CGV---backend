
const form = document.querySelector('#profile-setup-form');
const studentInput = document.querySelector('#student-id');

const clubInput = document.querySelector('#club-input');
const clubPicker = document.querySelector('#club-picker');
const clubOptions = document.querySelector('#club-options');
const noClubCheckbox = document.querySelector('#no-club');

const errorMessage = document.querySelector('#setup-error');
const submitButton = document.querySelector('#setup-submit');

// DB에서 조회한 동아리 목록
let clubs = [];

// 사용자가 실제로 선택한 동아리 ID
let selectedClubId = null;


// ========================================
// 1. 오류 메시지
// ========================================

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
}

function clearError() {
    errorMessage.textContent = '';
    errorMessage.hidden = true;
}


// ========================================
// 2. 동아리 목록 닫기
// ========================================

function closeOptions() {
    clubOptions.hidden = true;
    clubInput.setAttribute('aria-expanded', 'false');
}


// ========================================
// 3. 동아리 선택
// ========================================

function selectClub(club) {
    selectedClubId = club.id;
    clubInput.value = club.name;

    closeOptions();
    clearError();
}


// ========================================
// 4. 동아리 목록 렌더링
// ========================================

function renderOptions() {

    if (noClubCheckbox.checked) {
        closeOptions();
        return;
    }

    const keyword = clubInput.value.trim().toLowerCase();

    const filteredClubs = clubs.filter(club =>
        club.name.toLowerCase().includes(keyword)
    );

    // 기존 목록 삭제
    clubOptions.replaceChildren();

    if (filteredClubs.length === 0) {
        const empty = document.createElement('div');

        empty.className = 'club-option-empty';
        empty.textContent = '검색 결과가 없습니다.';

        clubOptions.appendChild(empty);

    } else {
        filteredClubs.forEach(club => {

            const option = document.createElement('button');

            option.type = 'button';
            option.className = 'club-option';
            option.setAttribute('role', 'option');
            option.textContent = club.name;

            option.addEventListener('click', () => {
                selectClub(club);
            });

            clubOptions.appendChild(option);
        });
    }

    clubOptions.hidden = false;
    clubInput.setAttribute('aria-expanded', 'true');
}


// ========================================
// 5. 동아리 검색창 이벤트
// ========================================

// 클릭하면 전체 목록 표시
clubInput.addEventListener('focus', () => {
    renderOptions();
});

// 입력할 때마다 목록 필터링
clubInput.addEventListener('input', () => {
    selectedClubId = null;
    clearError();
    renderOptions();
});

// 키보드 조작
clubInput.addEventListener('keydown', (event) => {

    if (event.key === 'Escape') {
        closeOptions();
    }

    if (event.key === 'ArrowDown' && !clubOptions.hidden) {
        event.preventDefault();

        const firstOption = clubOptions.querySelector(
            '.club-option'
        );

        firstOption?.focus();
    }
});

clubOptions.addEventListener('keydown', (event) => {

    if (event.key === 'Escape') {
        closeOptions();
        clubInput.focus();
    }
});

// 검색창 외부 클릭 시 목록 닫기
document.addEventListener('click', (event) => {

    if (!clubPicker.contains(event.target)) {
        closeOptions();
    }
});


// ========================================
// 6. 소속 동아리 없음 체크박스
// ========================================

noClubCheckbox.addEventListener('change', () => {

    if (noClubCheckbox.checked) {

        // 선택한 동아리 초기화
        selectedClubId = null;

        // 검색창 초기화 및 비활성화
        clubInput.value = '';
        clubInput.disabled = true;

        closeOptions();

    } else {
        // 다시 동아리를 선택할 수 있도록 활성화
        clubInput.disabled = false;
    }

    clearError();
});


// ========================================
// 7. 초기 데이터 조회
// ========================================

async function initialize() {

    // 현재 Google 로그인 사용자 정보 조회
    const userResponse = await fetch('/auth/me');

    const contentType = userResponse.headers.get('content-type') || '';

    if (!userResponse.ok ||
        !contentType.includes('application/json')) {

        window.location.replace('/login.html');
        return;
    }

    const user = await userResponse.json();

    // 이미 추가 정보 등록을 완료한 사용자
    if (user.studentId != null) {
        window.location.replace('/mypage.html');
        return;
    }

    // DB에서 동아리 목록 조회
    const clubResponse = await fetch('/api/clubs');

    if (!clubResponse.ok) {
        throw new Error('동아리 목록 조회 실패');
    }

    clubs = await clubResponse.json();

    if (!Array.isArray(clubs)) {
        throw new Error('동아리 목록 형식 오류');
    }
}


// ========================================
// 8. 회원정보 등록
// ========================================

form.addEventListener('submit', async (event) => {

    event.preventDefault();
    clearError();

    const studentId = studentInput.value.trim();

    // 학번 필수 검사
    if (!/^[0-9]{8}$/.test(studentId)) {
        showError('학번은 숫자 8자리로 입력해 주세요.');
        return;
    }

    // 동아리 선택 또는 없음 체크 필수
    if (!noClubCheckbox.checked && selectedClubId === null) {
        showError('동아리를 선택하거나 소속 동아리 없음을 체크해 주세요.');
        return;
    }

    // Spring Security CSRF 정보
    const csrfToken = document
        .querySelector('meta[name="_csrf"]')
        ?.getAttribute('content');

    const csrfHeader = document
        .querySelector('meta[name="_csrf_header"]')
        ?.getAttribute('content');

    if (!csrfToken || !csrfHeader) {
        showError('보안 토큰을 확인할 수 없습니다. 페이지를 새로고침해 주세요.');
        return;
    }

    const headers = {
        'Content-Type': 'application/json'
    };

    headers[csrfHeader] = csrfToken;

    submitButton.disabled = true;
    submitButton.textContent = '등록 중...';

    try {

        const response = await fetch('/auth/profile', {
            method: 'POST',
            headers: headers,
            credentials: 'same-origin',
            body: JSON.stringify({
                studentId: studentId,
                clubId: noClubCheckbox.checked
                    ? null
                    : selectedClubId
            })
        });

        if (!response.ok) {

            const errorBody = await response.json()
                .catch(() => ({}));

            throw new Error(
                errorBody.detail ||
                errorBody.message ||
                `회원정보 등록에 실패했습니다. (${response.status})`
            );
        }

        // 저장 성공 시 마이페이지 이동
        window.location.replace('/mypage.html');

    } catch (error) {
        showError(error.message);

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = '회원정보 등록';
    }
});


// ========================================
// 9. 페이지 초기화
// ========================================

initialize().catch(() => {
    showError('동아리 목록을 불러오지 못했습니다. 새로고침해 주세요.');
    submitButton.disabled = true;
});
