# Vercel(프론트) + Render(백엔드) 배포 가이드

## 구조
- 이 프로젝트의 화면은 Thymeleaf(서버 렌더링)라서 HTML은 Spring이 만든다.
- **Vercel**: `src/main/resources/static`(CSS, JS)를 직접 서빙하고, 나머지 요청(페이지, `/api/**`, 로그인)은 Render로 프록시한다 (`vercel.json`).
- **Render**: Spring Boot 백엔드를 Docker로 실행한다 (`render.yaml`, `Dockerfile`).
- 사용자는 항상 **Vercel 주소**로 접속한다. 같은 도메인이라 로그인 쿠키·CSRF가 그대로 동작한다.

## 0. 먼저
1. 이 브랜치를 develop으로 PR → 머지 (Render/Vercel은 develop을 배포).
2. 학교 DB(MariaDB 10.1)를 쓴다면 `feature/dto`의 LegacyMariaDBDialect 수정도 develop에 머지되어 있어야 한다.

## 1. Render (백엔드)
1. render.com 가입 (GitHub 로그인) → **New → Blueprint** → `2026-Web-Team-Project/hgv` 선택
   - 조직 저장소가 안 보이면 GitHub에서 Render 앱에 조직 접근 권한을 허용.
   - Blueprint 대신 **New → Web Service → Docker**로 만들어도 된다 (이름 `hgv-backend`, 브랜치 `develop`, Free).
2. 환경변수 입력:
   | 키 | 값 |
   |---|---|
   | `APP_PUBLIC_URL` | Vercel 주소, 예: `https://hgv.vercel.app` (끝에 `/` 없이) |
   | `DB_URL` | `jdbc:mariadb://<호스트>:<포트>/<DB이름>` |
   | `DB_USERNAME`, `DB_PASSWORD` | DB 계정 |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth 클라이언트 |
   | `TOSS_CLIENT_KEY`, `TOSS_SECRET_KEY` | Toss 테스트 키 |
3. 배포 후 주소 확인 (예: `https://hgv-backend.onrender.com`). 이름이 달라졌다면 `vercel.json`의 `destination` 주소를 그 주소로 바꿔서 커밋.
4. Render가 DB에 접속할 수 있어야 한다. 학교 DB가 외부 접속을 막으면 외부 MySQL/MariaDB(예: Aiven 무료 MySQL)를 써야 한다.

## 2. Vercel (프론트)
1. vercel.com 가입 → **Add New → Project** → 같은 저장소 Import
2. Framework Preset: **Other**, Root Directory: 그대로(저장소 루트). 빌드 설정은 `vercel.json`이 지정한다.
3. Production Branch를 `develop`으로 (Settings → Git).
4. Deploy → 나온 주소를 Render의 `APP_PUBLIC_URL`에 넣고 Render 재배포.

## 3. Google Cloud Console
사용자 인증 정보 → OAuth 클라이언트 → **승인된 리디렉션 URI**에 추가:
`https://<vercel 주소>/login/oauth2/code/google`

## 4. 확인
- Vercel 주소 접속 → 메인, 로그인, 마이페이지, 좌석 선택, Toss 테스트 결제 순서로 확인.
- Render 무료 플랜은 15분 동안 요청이 없으면 잠든다. 시연 직전에 한 번 접속해 깨워 둘 것 (첫 응답 최대 1분).
- 업로드한 포스터 이미지는 Render 재배포 시 사라진다.
- 로그인은 Vercel 주소에서만 된다 (Render 주소로 직접 들어가면 OAuth 리다이렉트가 Vercel로 감).
