# 모바일 청첩장 웹서비스 템플릿

비개발자도 **데이터 파일 1개만 수정**해서 고객별 청첩장을 운영할 수 있도록 만든 템플릿입니다.

## 1) 프로젝트 구조

```bash
habit-invitation001/
├─ data/
│  ├─ invites.json      # 고객별 청첩장 데이터(가장 많이 수정)
│  └─ guestbook.json    # 방명록 저장 파일(자동 생성/수정)
├─ public/
│  ├─ index.html        # 공통 템플릿 레이아웃
│  ├─ styles.css        # 디자인/프레임 스타일
│  ├─ app.js            # 화면 렌더링 + 방명록 + 음악 + 복사 기능
│  └─ assets/
│     ├─ frames/        # 상단/중단/하단 프레임 이미지
│     ├─ gallery/       # 샘플 갤러리 이미지
│     └─ music/         # 배경음악 파일 위치
├─ server.js            # API 서버(만료, 방명록, 링크 라우팅)
└─ package.json
```

## 2) 실행 방법

```bash
npm install
npm run dev
```

브라우저에서 아래 주소를 열면 됩니다.
- `http://localhost:3000/i/minji-junho`

## 3) 초보자가 수정할 파일 (핵심)

### `data/invites.json`만 열어서 수정하세요.

아래 항목이 한 고객의 청첩장입니다.

- `slug`: 고객 링크 주소
  - 예: `minji-junho` → `/i/minji-junho`
- `createdAt`: 생성일
- `expiresAt`: 만료일(직접 넣거나 비워도 됨)
  - 비우면 서버가 `createdAt + 90일`로 자동 계산
- `groomName`, `brideName`, `greetingText`, `weddingDate` 등 문구 전체
- `mapLink`: 지도 링크
- `musicEnabled`: `true`/`false`
- `musicFile`: 음악 파일 경로
- `photoZoomEnabled`: 갤러리 확대 기능 on/off
- `galleryImages`: 사진 경로 배열
- `accounts.groom[]`, `accounts.bride[]`: 계좌 정보

## 4) 고객별 청첩장 추가 방법

1. `data/invites.json`의 `invites` 배열에 새 객체를 복사해서 추가
2. `slug`를 고유값으로 변경 (중복 금지)
3. 날짜/문구/사진/계좌/지도 수정
4. 필요한 이미지/음악 파일을 `public/assets` 아래에 업로드
5. 링크 전달: `https://내도메인/i/새-slug`

## 5) 필수 기능 구현 내용

### 링크 만료 (90일)
- 서버가 `expiresAt` 또는 `createdAt + 90일`로 만료 여부를 계산
- 만료되면 화면에 `청첩장 기간이 종료되었습니다` 문구만 표시

### 방명록
- 저장 항목: 이름, 메시지, 작성일
- 삭제: 작성 시 입력한 비밀번호로 삭제
- 관리자 숨김: `/api/guestbook/:slug/hide` + `x-admin-key` 헤더
- 스팸 방지: 동일 IP 기준 30초 작성 제한 + 길이 제한

### 배경음악
- 자동재생 없이 버튼 클릭 시 재생
- on/off 토글 버튼 제공

### 계좌 복사
- 신랑측/신부측 각각 복사 버튼
- 복사 후 안내 문구 표시

### 갤러리 확대 on/off
- `photoZoomEnabled: true`이면 클릭 확대 모달
- `false`이면 확대 없이 일반 표시

## 6) 배포 방법 (가장 쉬운 방법)

### Render(권장)
1. GitHub에 이 프로젝트 업로드
2. [Render](https://render.com)에서 New Web Service 생성
3. Build Command: `npm install`
4. Start Command: `npm start`
5. 배포 완료 후 도메인 발급

### 환경변수(선택)
- `PORT`: 서버 포트
- `ADMIN_KEY`: 관리자 숨김 API용 키 (반드시 변경 권장)

## 7) 프레임 이미지 교체 방법

현재는 샘플 SVG 파일이 들어 있습니다.
아래 파일을 고객이 준 실제 프레임으로 교체하세요.
- `public/assets/frames/top-frame.svg`
- `public/assets/frames/middle-frame.svg`
- `public/assets/frames/bottom-frame.svg`

PNG/JPG를 쓰고 싶으면 `styles.css`의 배경 경로만 바꾸면 됩니다.

## 8) 운영 팁

- 한 고객 = `invites.json`의 객체 1개
- 링크 만료 정책은 데이터로 관리
- 디자인은 템플릿 1개 유지, 데이터만 변경해서 반복 운영
- 백업: `data/invites.json`, `data/guestbook.json` 주기적으로 백업
