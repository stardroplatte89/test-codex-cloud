# 아키텍처

## 기술 스택

공통 개발 환경은 Node.js 24, npm 11 워크스페이스, TypeScript다.

| 영역 | 현재 사용 | 도입 예정과 역할 |
| --- | --- | --- |
| 웹 | React, Vite, Phaser | Zustand로 UI 상태를 관리하고 Socket.IO 클라이언트로 회의 대화 스트림을 수신한다. |
| API | NestJS | PostgreSQL에 경기 데이터를 저장하고, Zod로 API 입력을 검증한다. NestJS의 Socket.IO 게이트웨이는 회의 문구를 스트리밍한다. |
| 게임 규칙 및 AI | TypeScript 규칙 패키지 | LangGraph.js로 회의 생성 흐름을 구성하고 LangChain의 `@langchain/openai`로 LLM을 호출한다. |
| 검증 | Vitest, Playwright | Biome으로 린트와 포맷을 검사한다. |
| CI 및 배포 | GitHub Actions | Docker Compose로 로컬 서비스 구성을 관리하고 AWS에 배포한다. |
| 관측 | — | LangSmith로 LLM 실행을 추적하고, Sentry로 오류를 수집하고, PostHog로 제품 사용 지표를 수집한다. |

## 폴더 구조

| 현재 경로 | 내용 |
| --- | --- |
| `apps/web/src/` | React 화면, 스타일, Phaser 캠프 씬 |
| `apps/api/src/` | NestJS 진입점, 모듈, HTTP 컨트롤러와 단위 테스트 |
| `packages/game-core/src/` | 라운드 정산, AI 행동 평가, 결정론적 경기 시뮬레이션 |
| `tests/e2e/` | Playwright 브라우저 스모크 테스트 |
| `docs/spec/` | 게임 시스템, 밸런스 테스트, 에셋 원본 명세 |
| `.github/workflows/` | GitHub Actions CI 워크플로 |

| 추가 예정 경로 | 내용 |
| --- | --- |
| `apps/web/src/state/`, `apps/web/src/realtime/` | Zustand 스토어, Socket.IO 클라이언트 |
| `apps/api/src/realtime/`, `apps/api/src/persistence/` | 대화 스트리밍 게이트웨이, PostgreSQL 데이터 접근과 마이그레이션 |
| `apps/api/src/ai/` | LangGraph.js 회의 흐름, LangChain/OpenAI 연동과 LangSmith 추적 |
| `infra/` | Docker Compose와 AWS 배포 설정 |

에셋 제작과 배포 경로는 [개발 가이드의 에셋 경로](DEVELOPMENT.md#에셋-경로와-후속-개발)에 정리한다.

## 애플리케이션 경계

| 구성 | 책임 |
| --- | --- |
| `apps/web` | React는 HUD, 대화, 정책, 이벤트 모달과 입력 UI를 그린다. Phaser는 640×360 논리 해상도의 월드, 배경, 스프라이트와 효과를 그린다. |
| `apps/api` | NestJS가 HTTP 요청을 받고 게임 세션, 명령 검증 호출, 마감, 정산 및 공개 범위를 관리한다. |
| `packages/game-core` | 웹 프레임워크와 LLM에 의존하지 않는 Node.js용 TypeScript 규칙 패키지다. 제출 검증, 상태 전이, 난수, 정산, AI 행동 평가와 시뮬레이션을 맡는다. |

Scaffold의 공개 API는 `GET /api/health`다. 성공 응답은 HTTP 200과 `{"status":"ok"}`이다. 개발 환경에서 Vite가 `/api`를 NestJS로 프록시하며, 브라우저는 헬스 응답으로 연결 상태를 표시한다.

## 경기 상태와 비공개 제출

서버가 전체 경기 상태를 보유한다. 클라이언트와 AI에는 공개 상태와 해당 구성원 자신의 비공개 상태로 구성한 뷰를 제공한다. 클라이언트는 명령을 보내고 서버가 응답으로 반환한 상태를 렌더링한다. 회의용 LLM에는 허용된 정보만 전달하고, 생성된 문구는 발언과 설명에 사용한다.

회의 대화는 서버의 LangGraph.js 흐름에서 생성하고 Socket.IO로 웹에 전달할 예정이다. 게임 상태 전이, 행동 검증 및 정산은 TypeScript 규칙 패키지가 맡는다.

엔진의 `decisionView`는 공개 상태와 해당 구성원의 비공개 입력으로 AI 판단 화면을 만든다. 지출 단계에서는 자신의 실제 수확과 확정 노동을 사용하며, 다른 구성원의 수확과 아직 공개되지 않은 노동 정산은 보이지 않는다. 시뮬레이션에서도 같은 판단 화면·행동 검증·정산을 사용한다. 회의 문구 생성은 구조화된 공개 약속을 입력으로 받으며 생성에 실패하면 같은 약속을 템플릿으로 출력한다.

```text
이벤트·공급 갱신 → 소비·AP 계산 → 회의·정책
→ 비공개 채취·노동 → 개인별 수확 공개 → 비공개 투자·기여
→ 과제·안정도 정산 → 붕괴·승리 판정 → 결과 공개
```

서버는 단계별 마감과 최종 유효 제출을 관리한다. 유효하지 않은 수정 요청으로 앞선 유효본이 사라지지 않아야 한다. 채취와 공공 기여의 비례 배분, 순위, 과제·이벤트 정산은 엔진에서 처리한다. 공개 결과는 정산을 마친 뒤 구성하고, 채택 정책은 다음 한 라운드에 적용한다. [시스템 명세](docs/spec/game-system-design.md)

## 재현성 및 시뮬레이션

게임과 시뮬레이션은 같은 엔진의 제출 검증·정산·종료 규칙과 같은 정보 뷰를 사용한다. 시뮬레이션에서는 규칙 기반 AI와 지정 행동 스크립트로 모든 좌석을 채운다. Optuna 4.6.0은 후보를 선택하고 TypeScript 실행기는 경기와 지표를 계산한다. 런타임 경계에서 64비트 시드는 부호 없는 10진 문자열로 직렬화해 JavaScript `number`의 반올림을 피한다. 엔진은 시스템 명세대로 SHA-256 도메인별 입력을 구성한다. 시나리오, 좌석 회전, 공통 탐색·검증 시드와 실험 설정은 [테스트 및 밸런스 명세](docs/spec/game-test-plan.md)를 따른다.

## 에셋 데이터 흐름

제작 명세와 레퍼런스에서 후보를 만들고 사람이 승인한다. CLI는 승인본을 정규화·검증한 뒤 atlas와 manifest를 생성한다. React와 Phaser는 manifest의 Asset ID로 에셋을 조회한다. 소스·승인본·빌드 결과 경로와 관리 규칙은 [개발 가이드](DEVELOPMENT.md)에 둔다. Scaffold의 캠프 씬은 Phaser 그래픽으로 그리며 에셋 생성 API를 호출하지 않는다. [에셋 명세](docs/spec/Asset.md)
