# 공동체 생존

인간 플레이어와 AI가 자원을 나눠 공동체를 유지하면서 각자의 프로젝트를 완성하는 턴제 전략 게임이다. 회의에서 공개한 약속과 비공개로 제출한 행동이 협력과 경쟁에 영향을 준다.

현재 scaffold에서 React·Phaser 캠프 화면과 NestJS 헬스 체크를 실행할 수 있다. 라운드 진행과 플레이 가능한 게임은 후속 단계다.

## 빠른 시작

Node.js 24와 npm 11이 필요하다. Node.js 버전은 `.nvmrc`에 기록되어 있다.

```sh
npm ci
npm run dev
```

웹 화면은 `http://localhost:3000`, 헬스 체크는 `http://localhost:3001/api/health`에서 확인할 수 있다. 웹은 가로 화면을 지원한다. 기본 실행에 API 키는 필요 없다.

## 기술 스택과 저장소 구조

React·Vite·Phaser 웹은 `apps/web/`, NestJS API는 `apps/api/`, TypeScript 게임 규칙 패키지는 `packages/game-core/`에 있다. Vitest와 Playwright로 검증하고 GitHub Actions에서 CI를 실행한다.

Zustand·Socket.IO, PostgreSQL·Zod, LangGraph.js·LangChain/OpenAI, Biome, Docker Compose·AWS, LangSmith·Sentry·PostHog는 도입 예정이다. 구성 요소별 역할과 배치할 경로는 [아키텍처](ARCHITECTURE.md#기술-스택)에서 확인할 수 있다.

## 주요 문서

| 문서 | 내용 |
| --- | --- |
| [PRD](PRD.md) | 게임 목표, 플레이 흐름, MVP 완료 기준 |
| [아키텍처](ARCHITECTURE.md) | 기술 스택, 폴더 구조, 웹·서버·엔진 경계와 데이터 흐름 |
| [개발 가이드](DEVELOPMENT.md) | 개발 환경, 빌드, 테스트, 에셋 작업 |
| [기여 규칙](AGENTS.md) | 변경 검증, 커밋, 푸시 절차 |
| [게임 시스템 명세](docs/spec/game-system-design.md) | 자세한 규칙, 수식, AI와 난수 |
| [테스트 및 밸런스 명세](docs/spec/game-test-plan.md) | 규칙 테스트 사례, 시뮬레이션, 지표와 초기 실험 결과 |
| [에셋 명세](docs/spec/Asset.md) | 화면과 에셋 규격, 제작 및 검수 절차 |
