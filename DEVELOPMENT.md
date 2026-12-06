# 개발 가이드

## 설치와 실행

Node.js 24.22.3과 npm 11을 사용한다. Node.js 버전 관리자 사용 시 저장소 루트에서 `nvm use`로 선택할 수 있다.

```sh
npm ci
npm run dev
```

웹은 `http://localhost:3000`, API는 `http://localhost:3001/api/health`를 사용한다. 헬스 응답은 `{"status":"ok"}`이다. 웹을 거치는 요청은 `http://localhost:3000/api/health`로 확인할 수 있다. 두 프로세스는 같은 터미널에서 실행되며 Ctrl+C로 종료한다.

현재 부팅에는 Node.js와 npm이 필요하다. PostgreSQL, Docker Compose, AWS 및 외부 서비스 연동은 도입 예정이다. 전체 스택과 폴더별 책임은 [아키텍처](ARCHITECTURE.md#폴더-구조)를 참고한다.

## 검증

루트에서 실행한다.

```sh
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Playwright는 웹과 API를 직접 시작한다. 별도로 실행한 개발 서버가 있으면 먼저 종료해 3000·3001 포트를 비운다. Chromium이 사전 설치된 Cloud에서는 브라우저 설치 대신 다음 명령을 사용한다.

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
```

CI는 lockfile로 설치하고 타입 검사, 빌드, Vitest, Playwright를 실행한다. Playwright는 1920×1080과 844×390에서 가로 화면과 API 연결, 세로 화면에서 회전 안내를 검사한다. API 빌드 결과는 `npm run start -w @game/api`로 실행할 수 있다. 웹 빌드 결과는 `apps/web/dist/`에 생성되며 배포 시 동일 오리진에서 `/api`를 NestJS로 연결한다.

린트와 포맷 검사는 Biome 도입 후 CI에 추가한다.

### AI 전략 비교

```sh
npm run build -w @game/core
node packages/game-core/scripts/compare-ai.mjs 1 2
node packages/game-core/scripts/compare-ai.mjs 1001 1002
````

두 숫자는 시작과 끝 시드 인덱스다. 한 번에 같은 패널의 범위를 지정한다. 선택적으로 뒤에 `common`, `lookahead`, `adaptive`를 넘겨 비교할 전략을 고른다. 출력에는 5·6·8·10인별 대조군·실험군 승리와 붕괴 건수, 판단당 평균 시간, 전체 차이가 포함된다. 전체 패널은 탐색 `1 1000`, 검증 `1001 2000`이다. [테스트 및 밸런스 명세](docs/spec/game-test-plan.md)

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
