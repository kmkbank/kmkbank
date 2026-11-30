# 입금 관리 플랫폼 — Phase 1 (기반 구축)

## 이번 단계에 구현된 것
- Google 로그인 / 로그아웃 (Firebase Authentication)
- 로그인 시 사용자 프로필 저장 (`users/{uid}`)
- 기본 레이아웃 (PC·모바일 반응형)
- 워크스페이스 생성, 목록, 상세 조회
- 워크스페이스 이름 변경 (소유자만)
- Firestore 보안 규칙 (워크스페이스 단위 권한 분리)
- 도메인 검증 로직 단위 테스트

## 아직 구현하지 않은 것 (다음 단계)
- Phase 2: 프로젝트 관리, 납부자 등록, 멤버 초대, 권한 변경
- 프로필 수정 화면 (현재는 로그인 정보 표시만 제공)
- 워크스페이스 삭제 (거래 원장 보존 원칙 때문에 삭제 방식을 Phase 2 이후 따로 정합니다)
- 이메일/비밀번호 가입 및 비밀번호 재설정은 요구사항에 따라 Google 로그인만 지원하므로 제외했습니다.

## 1. 설치
```bash
npm install
```

## 2. 환경변수 설정
1. `.env.example`을 복사해서 `.env` 파일을 만듭니다.
2. Firebase 콘솔 > 프로젝트 설정 > 일반 > 내 앱 > 웹 앱 구성에서 `apiKey`, `messagingSenderId`, `appId` 값을 복사해 넣습니다.
3. `.env`는 GitHub에 올리지 않습니다 (.gitignore에 포함).

## 3. Firebase 콘솔 설정 (최초 1회)
1. **Authentication** > 시작하기 > 로그인 방법 > **Google** 사용 설정
2. **Firestore Database** > 데이터베이스 만들기 > 위치 `asia-northeast3 (서울)` 선택, 프로덕션 모드
3. Firestore 보안 규칙 배포:
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules
   ```
   또는 콘솔 > Firestore > 규칙 탭에 `firestore.rules` 내용을 붙여넣고 게시합니다.
4. Authentication > 설정 > 승인된 도메인에 `localhost`가 있는지 확인합니다. 배포 후에는 `mkmk-de798.web.app`도 추가되어 있는지 확인합니다.

## 4. 실행과 테스트
```bash
npm run dev        # 개발 서버 (http://localhost:5173)
npm test           # 단위 테스트
npm run build      # 타입 검사 + 프로덕션 빌드
```

확인 순서
1. Google 계정으로 로그인
2. 워크스페이스 생성 → 목록에 표시되는지 확인
3. 워크스페이스 클릭 → 이름 변경 가능 여부 확인 (소유자)
4. 다른 Google 계정으로 로그인 → 첫 번째 계정의 워크스페이스 주소를 직접 입력하면 "접근 권한이 없습니다"가 나오는지 확인 (데이터 분리 검증)

## 5. GitHub에 올리기
```bash
git init
git add .
git commit -m "feat: Phase 1 기반 구축 (인증, 워크스페이스, 레이아웃)"
git branch -M main
git remote add origin https://github.com/<계정명>/<저장소명>.git
git push -u origin main
```

## 6. 배포 (Firebase Hosting)
```bash
npm run build
npx firebase-tools deploy --only hosting
```

## 폴더 구조
```
src/
  app/            라우팅, 보호 라우트
  lib/            Firebase 초기화
  types/          공용 타입
  domain/         순수 비즈니스 로직 (검증, 권한 표시명)
  components/     공용 UI, 레이아웃
  features/
    auth/         인증 컨텍스트, 로그인 화면
    workspace/    워크스페이스 서비스, 목록/상세 화면
firestore.rules   보안 규칙
```
