# 입금 관리 플랫폼 — Phase 2 (프로젝트 · 납부자 · 멤버 관리)

## Phase 2에 구현된 것
- 워크스페이스 개요 화면과 탭 네비게이션 (개요 / 프로젝트 / 멤버)
- 프로젝트 생성, 목록, 상세, 정보 수정 (관리자 이상)
- 납부자 등록: 한 명씩 추가, 여러 명 한 번에 붙여넣기, 수정, 삭제
  - 학번 중복 검사 (같은 프로젝트 안에서)
  - 붙여넣기 형식: `이름,학번,금액` (금액 생략 시 기본 금액 적용), 한 줄에 한 명, 최대 200명
- 멤버 초대: 소유자가 Google 계정 이메일로 초대 (관리자 / 조회 전용)
- 받은 초대 수락 · 거절 (워크스페이스 목록 상단)
- 멤버 권한 변경, 멤버 제거, 본인 탈퇴
- 권한에 따라 버튼 숨김 + 보안 규칙으로 서버에서도 한 번 더 검사

## 권한 요약
| 기능 | 소유자 | 관리자 | 조회 전용 |
|---|---|---|---|
| 워크스페이스 이름 변경 | O | X | X |
| 프로젝트 생성·수정 | O | O | X |
| 납부자 등록·수정·삭제 | O | O | X |
| 멤버 초대·권한 변경·제거 | O | X | X |
| 조회 | O | O | O |

## 아직 구현하지 않은 것
- 입금 연결, 납부 현황 계산 (Phase 3). 지금 화면의 "입금 연결 전"은 이 때문입니다.
- 프로젝트 삭제 (거래 보존 원칙에 따라 Phase 3 이후 정책 확정 후 추가)
- 프로젝트 완료(정산) 처리 (Phase 5)
- 초대 이메일 발송: 현재는 초대 목록에 등록되며, 초대받은 사람이 같은 Google 계정으로 로그인하면 워크스페이스 목록에 표시됩니다. 별도 메일은 보내지 않습니다.

## 1. 설치와 실행
```bash
npm install
npm test          # 단위 테스트
npm run dev       # http://localhost:5173
npm run build     # 타입 검사 + 빌드
```
`.env`는 Phase 1과 동일합니다. 없다면 `.env.example`을 복사해서 Firebase 설정값을 넣으세요.

## 2. 보안 규칙 배포 (반드시 다시 배포)
Phase 2에서 규칙이 바뀌었습니다. 아래 중 하나로 반드시 갱신하세요.
```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules
```
또는 콘솔 > Firestore > 규칙에 `firestore.rules` 내용을 붙여넣고 게시합니다.

## 3. 테스트 순서 (수동)
1. 계정 A로 로그인 → 워크스페이스 생성 → 프로젝트 생성 → 납부자 2~3명 등록
2. 붙여넣기 테스트: `홍길동,202424692,50000` 형식으로 여러 줄 입력 → 잘못된 줄(학번 누락 등)이 있으면 등록이 막히고 줄 번호가 표시되는지 확인
3. 같은 학번을 다시 등록 → "이미 등록된 학번입니다" 메시지 확인
4. 멤버 탭 → 계정 B 이메일을 "조회 전용"으로 초대
5. 계정 B로 로그인 → 워크스페이스 목록의 "받은 초대"에서 수락 → 프로젝트 목록은 보이지만 등록·수정 버튼이 없는지 확인
6. 계정 B가 워크스페이스 주소를 직접 열어 소유자 전용 기능을 시도해도 실패하는지 확인 (보안 규칙 검증)
7. 계정 A에서 계정 B의 권한을 "관리자"로 바꾸고, 계정 B가 프로젝트를 수정할 수 있는지 확인

## 4. GitHub 업로드
```bash
git add .
git commit -m "feat: Phase 2 프로젝트, 납부자, 멤버 관리"
git push
```

## 폴더 구조 (Phase 2 추가분)
```
src/
  domain/
    project.ts          납부자/프로젝트 검증, 붙여넣기 파서, 금액 표시
    permissions.ts      역할별 권한 판단
  types/
    project.ts          프로젝트·납부자 타입
    member.ts           멤버·초대 타입
  features/
    workspace/
      WorkspaceLayout.tsx    워크스페이스 공통 레이아웃, 탭, 권한 컨텍스트
      workspaceContext.ts    권한 컨텍스트 정의
      OverviewPage.tsx       개요 (이름 변경)
      WorkspaceListPage.tsx  목록 + 받은 초대 수락/거절
    projects/
      projectService.ts      프로젝트·납부자 데이터 접근
      ProjectForm.tsx        프로젝트 생성·수정 폼
      ProjectsPage.tsx       프로젝트 목록
      ProjectDetailPage.tsx  프로젝트 상세
      ParticipantSection.tsx 납부자 명단 (추가, 붙여넣기, 수정, 삭제)
    members/
      memberService.ts       멤버·초대 데이터 접근
      MembersPage.tsx        멤버 관리, 초대
firestore.rules              Phase 2 권한 규칙
```
