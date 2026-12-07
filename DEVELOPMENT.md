# 개발 가이드

## 설치와 실행

Node.js 24.22.3, npm 11, GNU Make를 사용한다. Node.js 버전 관리자 사용 시 저장소 루트에서 `nvm use`로 선택할 수 있다. 저장소 루트에서 `make`를 실행하면 사용할 수 있는 명령이 표시된다.

```sh
make install
make dev
```

웹은 `http://localhost:3000`, API는 `http://localhost:3001/api/health`를 사용한다. 헬스 응답은 `{"status":"ok"}`이다. 웹을 거치는 요청은 `http://localhost:3000/api/health`로 확인할 수 있다. 두 프로세스는 같은 터미널에서 실행되며 Ctrl+C로 종료한다.

현재 부팅에는 Node.js와 npm이 필요하다. PostgreSQL, Docker Compose, AWS 및 외부 서비스 연동은 도입 예정이다. 전체 스택과 폴더별 책임은 [아키텍처](ARCHITECTURE.md#폴더-구조)를 참고한다.

## 검증

변경 범위에 맞는 명령을 저장소 루트에서 선택해 실행한다.

| 명령 | 용도 |
| --- | --- |
| `make typecheck` | TypeScript 타입 검사 |
| `make build` | 모든 워크스페이스 빌드 |
| `make test` | Vitest 단위 시험 |
| `make install-chromium` | Playwright용 Chromium 설치 |
| `make test-e2e` | Playwright 브라우저 시험 |

특정 시험 파일만 실행하려면 `TEST_FILE`을 지정한다.

```sh
make test TEST_FILE=packages/game-core/src/ai.test.ts
make test-e2e TEST_FILE=tests/e2e/smoke.spec.ts
```

Playwright는 웹과 API를 직접 시작한다. 별도로 실행한 개발 서버가 있으면 먼저 종료해 3000·3001 포트를 비운다. Chromium이 사전 설치된 Cloud에서는 브라우저 설치 대신 다음 명령을 사용한다.

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium make test-e2e
```

CI는 lockfile로 설치하고 타입 검사, 빌드, Vitest, Playwright를 실행한다. Playwright는 1920×1080과 844×390에서 가로 화면과 API 연결, 세로 화면에서 회전 안내를 검사한다. `make build` 후 `make start-api`로 빌드된 API를 실행할 수 있다. 웹 빌드 결과는 `apps/web/dist/`에 생성되며 배포 시 동일 오리진에서 `/api`를 NestJS로 연결한다.

린트와 포맷 검사는 Biome 도입 후 CI에 추가한다.

### AI 전략 비교

```sh
make compare-ai SEED_START=1 SEED_END=2
make compare-ai SEED_START=1001 SEED_END=1002 STRATEGIES="common adaptive"
```

`make compare-ai`는 게임 엔진을 빌드하고 전략을 비교한다. `SEED_START`는 기본값이 1이고, `SEED_END`를 생략하면 시작 시드만 실행한다. 한 번에 같은 패널의 범위를 지정한다. 전체 패널은 탐색 `1~1000`, 검증 `1001~2000`이다. `STRATEGIES`를 생략하면 `common`, `lookahead`, `adaptive`를 모두 비교한다. 출력에는 5·6·8·10인별 대조군·실험군 승리와 붕괴 건수, 판단당 평균 시간, 전체 차이가 포함된다. [테스트 및 밸런스 명세](docs/spec/game-test-plan.md)

## 에셋 경로와 후속 개발

| 경로 | 내용 |
| --- | --- |
| `assets/specs/`, `assets/references/`, `assets/prompts/` | 제작 명세, 레퍼런스, 프롬프트 |
| `assets/sources/`, `assets/approved/` | 작업 원본과 사람이 승인한 원본 |
| `assets/metadata/`, `assets/licenses/` | 제작 이력, 출처와 라이선스 |
| `scripts/assets/` | 후속 Asset CLI |
| `apps/web/public/assets/` | 자동 생성한 배포 파일과 `manifest.json` |

수동·자동 후보는 같은 검수 과정을 거친다. 승인된 파일을 CLI가 검증하고, 게임은 manifest의 Asset ID를 사용한다. OpenAI Image API의 키는 제작 환경에서만 관리한다. PixelLab으로 MVP의 `idle`·`talk`를 제작할 때는 수동 가져오기를 기본으로 사용한다. PixelLab API는 자동화가 필요한 경우 추가한다. [에셋 명세](docs/spec/Asset.md)

후속 작업은 서버·웹의 첫 라운드 연결, AI 비교의 전체 검증 패널 실행, 대표 에셋과 파이프라인, 전체 게임 통합 순으로 진행한다. [테스트 및 밸런스 명세](docs/spec/game-test-plan.md)
