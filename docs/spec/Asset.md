# 2D 게임 에셋 제작 파이프라인 및 기술 명세

## 1. 목적

미술, 디자인, Photoshop 등의 전문 기술이 없는 개발자도
일관된 품질의 2D 게임 에셋을 제작하고 관리할 수 있는
표준화된 AI 기반 에셋 제작 파이프라인을 구축한다.

### 1.1 제작 원칙

- ChatGPT Image Generation을 주력 에셋 제작 도구로 사용한다.
- OpenAI API를 통해 에셋 생성 및 수정 작업을 자동화한다.
- PixelLab은 움직이는 스프라이트 제작에 특화하여 사용한다.
- 범용 에셋은 공개 에셋 라이브러리를 보조적으로 활용한다.
- 시각 효과는 가능한 경우 프로그래밍으로 구현한다.
- 직접 작화 및 수작업을 최소화한다.
- 반복적인 이미지 후처리는 코드로 자동화한다.
- 게임 로직과 에셋을 분리한다.
- 모든 에셋의 출처와 제작 이력을 관리한다.
- 게임 실행 중에는 이미지 생성 API를 호출하지 않는다.

## 2. 아트 디렉션

### 2.1 기본 스타일

| 항목 | 규격 |
|---|---|
| 장르 | 생존 전략 및 사회적 시뮬레이션 |
| 그래픽 | 2D Pixel Art |
| 시점 | 3/4 Top-down |
| 카메라 | 고정형 |
| 분위기 | 몰입감 있는 생존 환경 |
| 조명 | 환경 및 이벤트에 따른 동적 변화 |
| UI | 현대적인 게임 인터페이스 |
| 화면 방향 | Landscape Only |

게임 월드는 픽셀 아트로 구현하되,
텍스트와 UI는 가독성을 우선한다.

### 2.2 Style Guide

에셋의 일관성을 유지하기 위해 공통 Style Guide를 제작한다.

포함 항목:

- 대표 캐릭터 초상화
- 대표 캐릭터 스프라이트
- 대표 게임 배경
- 대표 이벤트 이미지
- 대표 환경 오브젝트
- 기준 색상 팔레트
- 픽셀 밀도
- 명암 표현 방식
- 광원 방향
- 외곽선 표현 방식
- 카메라 각도
- 캐릭터와 사물의 크기 비율
- 금지 스타일 및 부적합 사례

Style Guide는 ChatGPT를 활용하여 제작한다.

승인된 대표 에셋은 이후 모든 이미지 생성 작업에서
Reference Image로 활용한다.

각 에셋을 독립적인 프롬프트만으로 생성하지 않는다.

## 3. 화면 및 렌더링 규격

### 3.1 화면 규격

| 항목 | 규격 |
|---|---|
| 지원 방향 | 가로 환경 전용 |
| 기준 종횡비 | 16:9 |
| 논리적 게임 월드 해상도 | 640 × 360 |
| 기준 디스플레이 해상도 | 1920 × 1080 |
| 최소 QA 대상 해상도 | 844 × 390 |
| 지원 환경 | PC, 태블릿, 모바일 가로 환경 |
| 픽셀 보간 | Nearest Neighbor |
| 색상 공간 | sRGB |
| 세로 환경 | 화면 회전 안내 표시 |

### 3.2 렌더링 역할 분리

Phaser:

- 게임 배경
- 캐릭터 스프라이트
- 환경 오브젝트
- 스프라이트 애니메이션
- 조명
- 파티클
- 카메라 효과

React:

- 캐릭터 초상화
- 대화 인터페이스
- 자원 현황
- 이벤트 이미지 및 모달
- 정책 발의 및 투표 인터페이스
- 게임 통계
- HUD
- 설정 메뉴

### 3.3 반응형 처리

- 게임 월드의 기본 종횡비를 유지한다.
- Phaser Scale.FIT을 활용한다.
- 가능한 경우 정수 배율 확대를 적용한다.
- 이미지의 강제 가로 또는 세로 늘리기를 금지한다.
- 화면 비율 차이로 발생하는 여백은 UI 또는 배경으로 처리한다.
- React UI는 CSS 기반 반응형 레이아웃을 사용한다.
- 모바일 Safe Area 및 브라우저 UI 영역을 고려한다.

## 4. 기술 스택

| 도구 | 용도 | 우선순위 |
|---|---|---|
| ChatGPT Image Generation | 이미지 생성, 컨셉 제작, Reference 제작 및 수정 | 필수 |
| OpenAI API | 이미지 생성 및 편집 자동화 | 필수 |
| PixelLab | 움직이는 스프라이트 생성 | 필수 |
| Node.js / TypeScript | 에셋 제작 파이프라인 | 필수 |
| Sharp | 이미지 후처리 및 정규화 | 필수 |
| Zod | 에셋 명세 및 메타데이터 검증 | 필수 |
| MaxRects 기반 Packer | Texture Atlas 생성 | 권장 |
| Phaser | 게임 월드, 애니메이션, VFX | 필수 |
| React / CSS | UI 렌더링 | 필수 |
| Playwright | 시각적 회귀 테스트 | 필수 |
| Vitest | 파이프라인 테스트 | 필수 |
| Piskel | 스프라이트 미리보기 및 간단한 보정 | 선택 |
| Tiled | 타일 기반 맵 제작 | 선택 |
| 공개 에셋 라이브러리 | 범용 에셋 확보 | 선택 |

Photoshop 및 Illustrator 등의 전문 디자인 도구는
필수 의존성으로 사용하지 않는다.

### 4.1 제작 도구별 역할

| 에셋 | 주력 제작 도구 | 보조 도구 |
|---|---|---|
| 캐릭터 초상화 | ChatGPT / OpenAI API | Sharp |
| 표정 변형 | ChatGPT / OpenAI API | Sharp |
| 게임 배경 | ChatGPT / OpenAI API | Tiled |
| 이벤트 이미지 | ChatGPT / OpenAI API | Sharp |
| 정적 캐릭터 스프라이트 | ChatGPT / OpenAI API | Sharp |
| 움직이는 캐릭터 스프라이트 | PixelLab | Sharp |
| 움직이는 환경 스프라이트 | PixelLab | Sharp |
| 효과 텍스처 | ChatGPT / OpenAI API | 공개 에셋 |
| 실시간 시각 효과 | Phaser | ChatGPT / OpenAI API |
| 자원 및 상태 아이콘 | ChatGPT / OpenAI API | 공개 에셋 |
| 기타 오브젝트 | ChatGPT / OpenAI API | 공개 에셋 |
| UI 장식 | CSS / SVG | ChatGPT / OpenAI API |

## 5. 에셋 기술 명세

### 5.1 전체 에셋 규격

| 분류 | 기본 크기 | 배포 형식 |
|---|---|---|
| 캐릭터 초상화 | 256 × 256 | PNG |
| 게임 배경 | 640 × 360 | PNG / Lossless WebP |
| 이벤트 이미지 | 640 × 360 | PNG / Lossless WebP |
| 정적 캐릭터 스프라이트 | 32 × 48 | PNG |
| 움직이는 캐릭터 스프라이트 | 32 × 48 / Frame | PNG Atlas |
| 환경 스프라이트 | 16px 단위 | PNG Atlas |
| 프레임 기반 효과 | 64 × 64 / Frame | PNG Atlas |
| 파티클 | 16 × 16 / 32 × 32 | PNG Atlas |
| 자원 아이콘 | 32 × 32 | PNG |
| 상태 아이콘 | 24 × 24 | PNG / SVG |
| 기타 오브젝트 | 16px 단위 | PNG Atlas |
| 타일 | 16 × 16 | PNG |
| UI 장식 | 가변 | SVG / CSS |

위 해상도는 최종 게임 배포 규격이다.

AI 생성 모델의 출력 해상도와는 별개이며,
생성된 원본은 후처리 파이프라인을 통해 정규화한다.

단순 리사이징만으로 실제 픽셀 아트가 만들어지는 것은 아니므로
픽셀 밀도와 경계선에 대한 별도 시각적 검수를 수행한다.

### 5.2 캐릭터 초상화 (Portrait)

#### 제작 도구

- ChatGPT Image Generation
- OpenAI Image API
- Sharp

#### 용도

- 캐릭터 대화
- 캐릭터 선택
- 회의 참여자 표시
- 감정 및 반응 표현
- 캐릭터 정보 확인

#### 규격

| 항목 | 규격 |
|---|---|
| 크기 | 256 × 256 |
| 종횡비 | 1:1 |
| 구도 | 얼굴 및 상반신 중심 |
| 방향 | 정면 또는 고정된 3/4 방향 |
| 배경 | 투명 |
| 포맷 | PNG, RGBA |
| 표정 종류 | 6종 |
| 파일명 | {character_id}_{emotion}.png |

#### 표정 종류

- neutral: 평상시
- happy: 기쁨
- angry: 분노
- worried: 걱정
- suspicious: 의심
- surprised: 놀람

#### 제작 절차

1. 캐릭터의 성격, 역할 및 외형을 정의한다.
2. ChatGPT로 기본 초상화 후보를 생성한다.
3. 후보 중 가장 적합한 초상화를 승인한다.
4. 승인된 초상화를 Character Reference로 등록한다.
5. OpenAI API의 이미지 편집 기능을 이용하여 표정 변형을 생성한다.
6. 이미지 크기 및 투명 배경을 정규화한다.
7. 모든 표정의 얼굴 위치와 외형을 비교한다.
8. 승인된 이미지만 배포한다.

#### 제약 사항

- 표정 외의 얼굴 특징을 변경하지 않는다.
- 헤어스타일 및 의상을 유지한다.
- 캐릭터의 화면 내 위치와 크기를 유지한다.
- 독립적인 프롬프트로 각 표정을 생성하지 않는다.
- 텍스트, 워터마크 및 UI를 이미지에 포함하지 않는다.

### 5.3 게임 배경 (Background)

#### 제작 도구

- ChatGPT Image Generation
- OpenAI Image API
- Sharp
- Tiled (선택)

#### 용도

- 회의 공간
- 생존 거점
- 자원 수집 공간
- 메인 화면
- 라운드별 환경 변화 표현

#### 규격

| 항목 | 규격 |
|---|---|
| 크기 | 640 × 360 |
| 종횡비 | 16:9 |
| 시점 | 3/4 Top-down |
| 카메라 | 고정 |
| 포맷 | PNG / Lossless WebP |
| 배경 투명도 | 불필요 |

#### 레이어 구성

- Base: 바닥, 벽, 지형
- Props: 가구 및 환경 오브젝트
- Characters: 캐릭터 스프라이트
- Foreground: 캐릭터를 가리는 전경
- Effects: 조명, 파티클, 날씨

#### 제작 절차

1. 배경의 공간 구조를 정의한다.
2. 캐릭터 배치 영역과 주요 오브젝트의 위치를 정의한다.
3. ChatGPT로 배경 컨셉을 생성한다.
4. 대표 배경을 승인한다.
5. OpenAI API를 이용하여 추가 배경 및 변형 이미지를 생성한다.
6. 최종 해상도로 정규화한다.
7. 캐릭터 배치 좌표를 JSON으로 정의한다.
8. Phaser에서 캐릭터 및 효과를 오버레이한다.

#### 제작 제약

- 배경에 캐릭터를 포함하지 않는다.
- 텍스트 및 UI를 포함하지 않는다.
- 캐릭터 배치 공간을 확보한다.
- 모든 배경의 카메라 시점과 광원 방향을 통일한다.
- 시간대 변화는 이미지 재생성보다 조명 효과를 우선한다.

MVP에서는 AI 기반 고정형 배경을 기본으로 사용한다.

맵 변경 및 자유로운 캐릭터 이동이 필요한 경우에만
Tiled 기반 Tilemap을 도입한다.

AI로 생성한 단일 배경은 자동으로 레이어가 분리되지 않는다.
동적 오브젝트와 전경 요소가 필요한 경우 별도 에셋으로 제작한다.

### 5.4 이벤트 이미지 (Event Illustration)

#### 제작 도구

- ChatGPT Image Generation
- OpenAI Image API
- Sharp

#### 용도

- 재난
- 자원 감소 및 증가
- 생존 위기
- 새로운 기회
- 정책 및 사회적 갈등
- 라운드 이벤트

#### 규격

| 항목 | 규격 |
|---|---|
| 크기 | 640 × 360 |
| 종횡비 | 16:9 |
| 포맷 | PNG / Lossless WebP |
| 스타일 | 공통 Style Guide 준수 |
| 파일명 | event_{event_id}.png |

#### 제작 절차

1. 이벤트 명세에서 이미지 제작에 필요한 정보를 추출한다.
2. 이벤트의 상황과 분위기를 프롬프트로 변환한다.
3. 공통 Style Reference를 입력한다.
4. OpenAI API를 이용하여 이미지 후보를 생성한다.
5. 이벤트 내용과 이미지가 일치하는지 검수한다.
6. 승인 후 후처리를 수행한다.
7. 이벤트 ID와 이미지를 연결한다.

이벤트 제목, 설명 및 수치는 이미지에 포함하지 않고
React에서 별도로 렌더링한다.

### 5.5 움직이는 스프라이트 (Animated Sprite)

#### 제작 도구

- ChatGPT / OpenAI API: 정적 Reference Sprite 제작
- PixelLab: 움직이는 스프라이트 생성
- Sharp: 프레임 추출 및 정규화
- Piskel: 애니메이션 검수 (선택)
- Phaser: 애니메이션 재생

#### 용도

- 캐릭터 대기 및 이동
- 캐릭터 발언 및 감정 표현
- 자원 수집 행동
- 환경 오브젝트의 움직임
- 프레임 기반 시각 효과

#### 규격

| 항목 | 규격 |
|---|---|
| 기본 캐릭터 프레임 | 32 × 48 |
| 배경 | 투명 |
| 포맷 | PNG, RGBA |
| 배포 방식 | Texture Atlas + JSON |
| 프레임 기준점 | 하단 중앙 |
| 기본 방향 | 정면 |
| 추가 방향 | 필요 시 4방향 |
| 재생 속도 | 6~12 FPS |

#### 캐릭터 애니메이션

| 상태 | 목표 프레임 수 | FPS | 반복 | 우선순위 |
|---|---:|---:|---|---|
| idle | 4 | 6 | Yes | 필수 |
| talk | 4 | 8 | Yes | 필수 |
| walk | 6 | 8 | Yes | 선택 |
| happy | 6 | 8 | No | 권장 |
| angry | 6 | 8 | No | 권장 |
| surprised | 4 | 8 | No | 권장 |
| collect | 6 | 8 | No | 선택 |

실제 프레임 수는 PixelLab의 생성 결과와
애니메이션 품질에 따라 조정할 수 있다.

#### 환경 애니메이션

- 모닥불
- 물
- 흔들리는 식물
- 점멸하는 조명
- 기계 장치
- 연기
- 환경 특수 효과

#### 제작 절차

1. 승인된 캐릭터 초상화를 확보한다.
2. ChatGPT 또는 OpenAI API로 정적 스프라이트를 생성한다.
3. 정적 스프라이트의 픽셀 크기와 외형을 검수한다.
4. 승인된 Reference Sprite를 PixelLab에 입력한다.
5. PixelLab의 Animate with Text 기능으로 움직임을 생성한다.
6. 생성된 애니메이션을 다운로드한다.
7. 에셋 파이프라인으로 가져온다.
8. Sprite Sheet 또는 개별 프레임을 추출한다.
9. 프레임 크기 및 발 위치를 정규화한다.
10. 애니메이션 반복 재생을 검수한다.
11. Texture Atlas로 패킹한다.
12. Phaser Animation으로 등록한다.

#### 파이프라인 구조

```mermaid
flowchart TD
    A[승인된 캐릭터 초상화]
    A --> B[OpenAI 정적 스프라이트 생성]
    B --> C[Reference Sprite 승인]
    C --> D[PixelLab 애니메이션 생성]
    D --> E[Sprite Sheet 다운로드]
    E --> F[프레임 추출 및 정렬]
    F --> G[애니메이션 Preview]
    G --> H{검수}
    H -->|반려| D
    H -->|승인| I[Texture Atlas 생성]
    I --> J[Phaser Animation 등록]
```

#### 제작 제약

- 개별 프레임을 독립적으로 생성하지 않는다.
- 프레임마다 캐릭터 크기가 변하지 않도록 한다.
- 발 위치를 기준으로 프레임을 정렬한다.
- 캐릭터의 외형과 의상을 유지한다.
- 반복 애니메이션의 시작과 끝이 자연스러워야 한다.
- PixelLab의 출력 해상도가 배포 규격과 다를 경우 정규화한다.
- 단순 이동, 확대, 흔들림 등은 Phaser Tween을 우선 사용한다.

#### PixelLab 이용 정책

- 초기에는 무료 플랜을 활용한다.
- 무료 플랜에서 지원하는 Animate with Text 기능을 우선 사용한다.
- 생성 횟수 및 기능별 사용량 제한을 고려한다.
- 유료 전용 기능을 필수 의존성으로 사용하지 않는다.
- MVP에서는 수동 생성 및 Import를 기본으로 한다.
- 필요 시 PixelLab API를 통한 자동화를 추가한다.

### 5.6 시각 효과 (VFX)

#### 제작 도구

- Phaser: 실시간 효과 구현
- ChatGPT / OpenAI API: 효과 텍스처 제작
- PixelLab: 움직이는 효과 스프라이트 제작
- 공개 에셋: 범용 파티클 및 효과 텍스처

#### 구현 방식

| 효과 | 구현 방식 |
|---|---|
| 캐릭터 발언 강조 | Tween + Outline |
| 자원 증가 | Floating Text + Particle |
| 자원 감소 | Tint + Pulse |
| 정책 통과 | Glow + Particle |
| 정책 부결 | Fade + Shake |
| 캐릭터 갈등 | Tint + Reaction Icon |
| 위기 이벤트 | Camera Shake + Overlay |
| 라운드 전환 | Fade Transition |
| 시간대 변화 | Color Overlay |
| 비, 눈, 먼지 | Particle Emitter |
| 불꽃 및 연기 | Particle / Animated Sprite |

#### 이미지 기반 효과 규격

- 기본 프레임: 64 × 64
- 파티클 텍스처: 16 × 16 또는 32 × 32
- 포맷: PNG, RGBA
- 프레임 수: 4~12
- 재생 속도: 8~12 FPS
- 필요 시 Additive Blend 적용

#### 제작 원칙

- 단순 효과는 코드로 구현한다.
- 효과 이미지가 필요한 경우 OpenAI API로 제작한다.
- 프레임 기반 애니메이션이 필요한 경우 PixelLab을 사용한다.
- 동일한 효과 텍스처를 여러 상황에서 재사용한다.
- 모바일 환경에서는 파티클 수를 제한한다.
- 대화 및 통계 UI의 가독성을 유지한다.
- 시각 효과 감소 및 비활성화 옵션을 제공한다.
- prefers-reduced-motion을 고려한다.

### 5.7 기타 에셋 (Miscellaneous)

#### 제작 도구

- ChatGPT Image Generation
- OpenAI Image API
- 공개 에셋
- CSS / SVG

#### 에셋 분류

| 분류 | 예시 | 기본 크기 |
|---|---|---|
| Resource | 공유 자원 아이콘 | 32 × 32 |
| Status | 경고, 생존 상태, 감정 | 24 × 24 |
| Policy | 정책 및 투표 아이콘 | 32 × 32 |
| Props | 가구, 도구, 상자 | 16px 단위 |
| Cursor | 선택 및 행동 표시 | 16 × 16 |
| Marker | 발언자 및 대상 표시 | 32 × 32 |
| Emote | 느낌표, 물음표 | 32 × 32 |
| Decoration | 테두리, 프레임 | 가변 |
| Placeholder | 로딩 및 누락 이미지 | 분류별 규격 |

#### 제작 원칙

- 게임에 고유한 이미지는 OpenAI API로 제작한다.
- 범용적인 이미지는 공개 에셋의 재사용을 고려한다.
- 여러 아이콘은 공통 Reference를 기반으로 생성한다.
- UI 장식은 CSS 및 SVG를 우선 사용한다.
- 동일 분류의 아이콘은 크기와 스타일을 통일한다.
- 색상만으로 중요한 상태를 구분하지 않는다.

## 6. 에셋 제작 파이프라인

### 6.1 전체 흐름

```mermaid
flowchart TD
    A[에셋 요구사항 정의]
    A --> B[Style Guide 및 Reference 참조]
    B --> C{에셋 유형}

    C -->|정적 이미지| D[ChatGPT / OpenAI API]
    C -->|움직이는 스프라이트| E[PixelLab]
    C -->|범용 에셋| F[공개 에셋]
    C -->|프로그래밍 효과| G[Phaser / CSS]

    D --> H[시각적 검수]
    E --> H
    F --> H

    H --> I{승인 여부}
    I -->|반려| C
    I -->|승인| J[자동 이미지 정규화]

    J --> K[기술 규격 검증]
    K --> L[Texture Atlas 및 Manifest 생성]

    L --> M[게임 내 Preview]
    G --> M

    M --> N{최종 검수}
    N -->|반려| C
    N -->|승인| O[배포]
```

### 6.2 제작 방식

#### Manual Mode

ChatGPT 및 PixelLab 웹 인터페이스를 사용하는 방식.

- 초기 컨셉 제작
- Style Guide 제작
- 대표 캐릭터 및 배경 제작
- 복잡한 이미지 편집
- 움직이는 스프라이트 생성
- 생성 결과를 직접 검수해야 하는 작업

생성된 이미지는 Asset CLI 또는 Asset Studio로 Import한다.

#### Automated Mode

OpenAI API를 사용하는 방식.

- 다수의 캐릭터 초상화 생성
- 캐릭터 표정 변형
- 이벤트 이미지 일괄 생성
- 배경 변형 생성
- 아이콘 및 오브젝트 생성
- 반복적인 이미지 수정
- 에셋 제작 이력 관리

MVP에서는 Manual Mode와 Automated Mode를 함께 지원한다.

### 6.3 에셋 명세 정의

모든 에셋은 제작 전에 YAML 또는 JSON으로 정의한다.

```yaml
id: character_scientist
category: character

description: 공동체의 생존을 연구하는 과학자

appearance:
  hair: silver
  outfit: dark_green_coat
  accessory: round_glasses

personality:
  - analytical
  - cautious

style:
  reference: references/character_style.png

portrait:
  provider: openai
  width: 256
  height: 256
  transparent: true
  emotions:
    - neutral
    - happy
    - angry
    - worried
    - suspicious
    - surprised

sprite:
  referenceProvider: openai
  animationProvider: pixellab
  frameWidth: 32
  frameHeight: 48
  transparent: true
  animations:
    idle:
      frames: 4
      fps: 6
      loop: true
    talk:
      frames: 4
      fps: 8
      loop: true

status: draft
```

### 6.4 AI 프롬프트 관리

프롬프트는 코드 및 에셋 명세와 함께 관리한다.

공통 구성:

- 에셋 유형
- 세계관
- 대상 설명
- 아트 스타일
- Reference Image
- 구도 및 시점
- 광원 방향
- 색상 팔레트
- 배경 조건
- 금지 요소
- 유지해야 할 요소

#### 초상화 생성 프롬프트

```text
Create a pixel art portrait for a survival strategy game.

Character:
{character_description}

Expression:
{emotion}

Style:
Match the provided style reference.
Use consistent pixel density, color palette,
lighting and clean pixel edges.

Composition:
Fixed head-and-shoulders portrait.

Constraints:
Transparent background.
No text, watermark or UI.
```

#### 초상화 편집 프롬프트

```text
Edit the provided character portrait.

Change only the facial expression to:
{emotion}

Preserve the character identity, hairstyle,
clothing, accessories, proportions, composition,
pixel density and color palette.

Do not change the background or camera angle.
```

#### 배경 생성 프롬프트

```text
Create a landscape pixel art game environment.

Environment:
{environment_description}

Camera:
Fixed 3/4 top-down perspective.

Style:
Match the provided environment reference.

Composition:
16:9 landscape.
Reserve sufficient space for character sprites.

Constraints:
No characters.
No text.
No UI.
No watermark.
```

#### 정적 스프라이트 생성 프롬프트

```text
Create a single full-body pixel art game sprite
based on the provided character portrait.

Preserve the character's hairstyle, outfit,
accessories and color palette.

Use a 3/4 top-down game perspective.
Keep the feet visible and centered.
Use a neutral idle pose.

Transparent background.
No shadows outside the sprite.
No text.
No additional objects.
```

#### PixelLab 애니메이션 프롬프트

```text
{animation_description}

Keep the original character appearance.
Fixed camera.
Stable character proportions.
Stable ground position.
Smooth animation.
```

### 6.5 OpenAI API 연동

OpenAI의 이미지 생성 및 편집 API를
에셋 제작 파이프라인의 핵심으로 사용한다.

사용 방식:

- Image API Generations: 신규 에셋 생성
- Image API Edits: 기존 에셋 및 Reference 기반 수정
- Responses API: 다단계 생성 및 편집이 필요한 경우 선택적 사용

#### Provider 추상화

```typescript
interface ImageGenerationProvider {
  generate(
    request: GenerateImageRequest
  ): Promise<GeneratedAsset[]>;

  edit(
    request: EditImageRequest
  ): Promise<GeneratedAsset[]>;
}

interface SpriteAnimationProvider {
  animate(
    request: AnimateSpriteRequest
  ): Promise<GeneratedAsset[]>;
}
```

구현 대상:

- OpenAIImageProvider
- PixelLabAnimationProvider
- ManualImportProvider

PixelLabAnimationProvider는 MVP에서 선택적으로 구현한다.

수동 생성 결과와 API 생성 결과 모두
동일한 후처리 파이프라인을 사용해야 한다.

#### 환경 변수

```dotenv
OPENAI_API_KEY=
OPENAI_IMAGE_MODEL=

PIXELLAB_API_KEY=

ASSET_MAX_RETRIES=3
ASSET_GENERATION_CONCURRENCY=2
ASSET_MAX_CANDIDATES=3
ASSET_DAILY_BUDGET_USD=5
```

PIXELLAB_API_KEY는 API 자동화를 사용하는 경우에만 필요하다.

이미지 모델은 환경 변수 또는 설정 파일로 관리한다.

#### 비용 및 안정성 관리

- ChatGPT 구독과 OpenAI API 과금을 구분한다.
- 생성 전 작업 수량 및 비용 예산을 확인한다.
- 일일 생성 비용 제한을 설정한다.
- 최대 동시 요청 수를 제한한다.
- Rate Limit 및 일시적인 오류에는 제한적으로 재시도한다.
- 동일한 명세와 Reference의 중복 생성을 방지한다.
- 생성 결과를 캐싱한다.
- 승인된 원본을 보존한다.
- 생성 모델 및 설정을 기록한다.
- API Key는 프론트엔드 번들에 포함하지 않는다.

CI 및 게임 런타임에서는 이미지 생성 API를 호출하지 않는다.

### 6.6 자동 이미지 후처리

Sharp 및 TypeScript를 이용하여 다음 작업을 수행한다.

1. 파일 형식 확인
2. 이미지 메타데이터 추출
3. 색상 공간 정규화
4. 투명 채널 확인
5. 불필요한 여백 제거
6. 이미지 및 프레임 분할
7. 종횡비 유지 및 크기 정규화
8. Padding 적용
9. 기준점 및 프레임 위치 정렬
10. 픽셀 아트 Nearest Neighbor 리사이징
11. 이미지 압축
12. 파일명 정규화
13. Content Hash 생성

투명 배경이 필요한 에셋은 생성 단계에서
투명 배경 출력을 우선 사용한다.

사용 모델에서 투명 배경을 지원하지 않거나
생성 결과에 문제가 있는 경우 별도 배경 제거를 수행한다.

Sharp만으로 의미 기반 배경 제거를 수행하지 않는다.

#### Sprite Sheet 처리

- 행과 열의 개수를 명세로 입력한다.
- 각 프레임의 영역을 계산한다.
- 개별 프레임을 추출한다.
- 프레임 크기를 통일한다.
- 발 위치 및 기준점을 정렬한다.
- 프레임 순서와 FPS를 기록한다.
- 애니메이션 Preview를 생성한다.

프레임별 독립적인 여백 제거로 인해
애니메이션 위치가 흔들리지 않도록 주의한다.

### 6.7 Texture Atlas 생성

| 항목 | 규격 |
|---|---|
| 최대 크기 | 2048 × 2048 |
| Padding | 2px |
| Edge Extrusion | 1px |
| 포맷 | PNG |
| 메타데이터 | Phaser 호환 JSON |
| 프레임 회전 패킹 | 비활성화 |

Atlas 분류:

- characters
- environment
- effects
- icons

대형 배경 및 이벤트 이미지는 개별 파일로 관리한다.

애니메이션 프레임의 원본 크기와 기준점 정보가
패킹 과정에서 유실되지 않도록 한다.

### 6.8 Asset Manifest

```json
{
  "version": 1,
  "assets": [
    {
      "id": "character.scientist.portrait.neutral",
      "type": "portrait",
      "provider": "openai",
      "path": "/assets/portraits/scientist_neutral.png",
      "width": 256,
      "height": 256
    },
    {
      "id": "background.meeting_room",
      "type": "background",
      "provider": "openai",
      "path": "/assets/backgrounds/meeting_room.png",
      "width": 640,
      "height": 360
    },
    {
      "id": "character.scientist.idle",
      "type": "animation",
      "provider": "pixellab",
      "atlas": "characters",
      "framePrefix": "scientist_idle_",
      "frames": 4,
      "fps": 6,
      "loop": true
    }
  ]
}
```

게임 코드에서는 파일 경로를 직접 참조하지 않고
Asset ID를 기준으로 에셋을 조회한다.

## 7. 디렉터리 구조

```text
project/
├── assets/
│   ├── specs/
│   │   ├── style.yaml
│   │   ├── characters/
│   │   ├── backgrounds/
│   │   ├── events/
│   │   ├── effects/
│   │   └── misc/
│   ├── references/
│   │   ├── style/
│   │   ├── characters/
│   │   └── environments/
│   ├── prompts/
│   │   ├── portrait.txt
│   │   ├── expression.txt
│   │   ├── background.txt
│   │   ├── event.txt
│   │   ├── sprite.txt
│   │   └── animation.txt
│   ├── sources/
│   │   ├── chatgpt/
│   │   ├── openai/
│   │   ├── pixellab/
│   │   └── external/
│   ├── approved/
│   │   ├── portraits/
│   │   ├── backgrounds/
│   │   ├── events/
│   │   ├── sprites/
│   │   ├── effects/
│   │   └── misc/
│   ├── maps/
│   ├── metadata/
│   └── licenses/
│
├── scripts/
│   └── assets/
│       ├── cli.ts
│       ├── schemas.ts
│       ├── config.ts
│       ├── providers/
│       │   ├── openai.ts
│       │   ├── pixellab.ts
│       │   └── manual.ts
│       ├── generate.ts
│       ├── edit.ts
│       ├── import.ts
│       ├── normalize.ts
│       ├── extract-frames.ts
│       ├── validate.ts
│       ├── pack.ts
│       ├── manifest.ts
│       └── preview.ts
│
├── public/
│   └── assets/
│       ├── portraits/
│       ├── backgrounds/
│       ├── events/
│       ├── atlases/
│       ├── maps/
│       └── manifest.json
│
└── src/
    ├── game/
    │   ├── assets/
    │   ├── animations/
    │   └── effects/
    └── asset-studio/
```

### 7.1 저장소 관리 원칙

- sources: 생성 및 다운로드한 원본
- approved: 검수 및 승인 완료된 제작 원본
- public/assets: 자동 생성된 배포 결과물
- specs: 에셋 제작 및 검증 명세
- references: 공통 스타일 및 캐릭터 기준 이미지
- prompts: 재사용 가능한 프롬프트 템플릿
- metadata: 생성 이력 및 제작 설정
- licenses: 외부 에셋 라이선스

대용량 원본은 Git LFS 또는 Object Storage를 활용할 수 있다.

배포 결과물을 직접 수정하지 않는다.

## 8. Asset CLI

에셋 제작 및 빌드 작업을 CLI로 자동화한다.

```bash
# 에셋 명세 생성
pnpm assets:spec

# OpenAI API 이미지 생성
pnpm assets:generate character_scientist

# 초상화 표정 일괄 생성
pnpm assets:generate character_scientist --type expressions

# 이벤트 이미지 일괄 생성
pnpm assets:generate --category events

# 기존 이미지 수정
pnpm assets:edit character_scientist

# ChatGPT 수동 생성 결과 Import
pnpm assets:import --provider chatgpt

# PixelLab 애니메이션 Import
pnpm assets:import --provider pixellab

# 공개 에셋 Import
pnpm assets:import --provider external

# 애니메이션 프레임 추출
pnpm assets:extract-frames

# 에셋 미리보기
pnpm assets:preview

# 에셋 승인
pnpm assets:approve character_scientist

# 에셋 정규화
pnpm assets:normalize

# 기술 규격 검증
pnpm assets:validate

# 배포 에셋 빌드
pnpm assets:build
```

### 8.1 CLI 구현 원칙

- 에셋 명세를 기반으로 동작한다.
- 제작 Provider와 후처리 로직을 분리한다.
- 수동 생성 및 API 생성 결과를 동일하게 처리한다.
- 기존 승인 에셋을 자동으로 덮어쓰지 않는다.
- 생성 실패 및 검증 실패 원인을 출력한다.
- 일괄 작업의 부분 실패를 허용하고 재실행을 지원한다.
- 에셋 빌드 결과의 재현성을 보장한다.

## 9. Asset Studio

미술 및 디자인 경험이 없는 사용자를 위한
경량 웹 기반 에셋 제작 및 관리 도구를 구축한다.

### 9.1 주요 기능

- 에셋 카테고리 선택
- 에셋 명세 작성 및 수정
- Reference Image 등록
- ChatGPT 생성 이미지 Import
- OpenAI API 이미지 생성
- OpenAI API 이미지 편집
- PixelLab 애니메이션 Import
- 공개 에셋 Import
- 생성 후보 비교
- 프롬프트 자동 구성
- 애니메이션 반복 재생
- Sprite Sheet 행 및 열 설정
- 배경 투명도 확인
- 실제 게임 화면 합성 Preview
- 기술 규격 검증 결과 확인
- 에셋 승인 및 반려
- 재생성
- 제작 비용 확인
- 라이선스 확인

사용자는 이미지를 직접 그리지 않고
요구사항 입력, 후보 선택, 승인 및 반려 작업을 수행한다.

### 9.2 에셋 상태 관리

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Generated
    Generated --> Review
    Review --> Rejected
    Rejected --> Draft
    Review --> Approved
    Approved --> Built
    Built --> Published
    Published --> Deprecated
```

### 9.3 구현 우선순위

#### Phase 1

- 에셋 Import
- 에셋 갤러리
- 애니메이션 Preview
- 기술 규격 검사
- 승인 및 반려

#### Phase 2

- OpenAI API 연동
- 이미지 생성 및 편집
- 프롬프트 템플릿 관리
- Reference Image 관리
- 캐릭터 및 배경 합성 Preview

#### Phase 3

- 일괄 생성
- 제작 비용 추적
- 에셋 버전 비교
- 에셋 사용 현황
- PixelLab API 연동 (선택)
- AI 기반 시각적 품질 검수 보조

완전한 그래픽 편집기 구축은 MVP 범위에서 제외한다.

## 10. 품질 관리 (QA)

### 10.1 자동 검증

- [ ] Asset ID가 중복되지 않는가?
- [ ] 파일명이 규칙에 맞는가?
- [ ] 이미지 크기가 명세와 일치하는가?
- [ ] 종횡비가 올바른가?
- [ ] 지원하는 파일 형식인가?
- [ ] 필요한 투명 채널이 존재하는가?
- [ ] 애니메이션 프레임 수가 일치하는가?
- [ ] 애니메이션 메타데이터가 존재하는가?
- [ ] Texture Atlas의 최대 크기를 초과하지 않는가?
- [ ] Manifest에서 참조하는 파일이 존재하는가?
- [ ] 제작 Provider 정보가 존재하는가?
- [ ] 외부 에셋 라이선스 정보가 존재하는가?
- [ ] 승인되지 않은 에셋이 배포에 포함되지 않았는가?

### 10.2 시각적 검증

- [ ] Style Guide와 일치하는가?
- [ ] 표정 변화에도 동일 캐릭터로 인식되는가?
- [ ] 초상화와 스프라이트의 외형이 일치하는가?
- [ ] 픽셀 밀도가 일관적인가?
- [ ] 불필요한 흐림이나 색상 노이즈가 없는가?
- [ ] 애니메이션이 자연스럽게 반복되는가?
- [ ] 프레임마다 위치가 불필요하게 흔들리지 않는가?
- [ ] 배경과 캐릭터의 시점이 일치하는가?
- [ ] 실제 게임 화면에서 선명하게 보이는가?
- [ ] 불필요한 텍스트나 오브젝트가 포함되지 않았는가?
- [ ] 모바일 가로 화면에서 UI와 에셋이 충돌하지 않는가?

AI 기반 검수는 보조 수단으로 사용하며
최종 승인은 사람이 수행한다.

### 10.3 시각적 회귀 테스트

Playwright를 이용하여 Screenshot Test를 수행한다.

테스트 대상:

- 메인 화면
- 회의 화면
- 캐릭터 대화
- 자원 수집
- 정책 발의 및 투표
- 이벤트 발생
- 라운드 전환

테스트 해상도:

- 1920 × 1080
- 1366 × 768
- 1280 × 720
- 844 × 390

테스트에서는 게임 상태, 랜덤 시드,
애니메이션 프레임 등을 고정한다.

## 11. 성능 최적화

### 11.1 로딩 전략

초기 로딩:

- 기본 게임 배경
- 기본 캐릭터 초상화
- 공통 캐릭터 애니메이션
- UI 아이콘
- 공통 효과 텍스처

지연 로딩:

- 이벤트 이미지
- 추가 배경
- 특수 애니메이션
- 사용 빈도가 낮은 에셋

### 11.2 초기 성능 목표

| 항목 | 목표 |
|---|---|
| 초기 이미지 다운로드 용량 | 5MB 이하 |
| 전체 MVP 이미지 다운로드 용량 | 30MB 이하 |
| Atlas 최대 크기 | 2048 × 2048 |
| 목표 프레임 레이트 | 60 FPS |
| 저사양 환경 목표 | 30 FPS 이상 |

실제 브라우저의 다운로드 용량과
GPU 텍스처 메모리 사용량을 구분하여 측정한다.

성능 목표는 모바일 환경의 실측 결과에 따라 조정한다.

### 11.3 캐싱

- Content Hash 기반 파일명
- 변경되지 않은 에셋의 브라우저 캐시 재사용
- 이벤트 이미지 Preloading
- CDN 및 HTTP Cache 활용
- Manifest와 실제 에셋 버전의 일치 보장

## 12. MVP 에셋 제작 범위

구성원 5~10명을 기준으로 산정한다.

| 에셋 | 예상 수량 | 제작 도구 |
|---|---:|---|
| 기본 캐릭터 초상화 | 5~10 | ChatGPT / OpenAI |
| 표정 변형 초상화 | 25~50 | OpenAI |
| 게임 배경 | 2~3 | ChatGPT / OpenAI |
| 이벤트 이미지 | 10~15 | OpenAI |
| 정적 캐릭터 스프라이트 | 5~10 | ChatGPT / OpenAI |
| 캐릭터 애니메이션 | 10~50 세트 | PixelLab |
| 환경 애니메이션 | 5~10 세트 | PixelLab |
| 공유 자원 아이콘 | 2 | OpenAI |
| 정책 및 상태 아이콘 | 10~20 | OpenAI / 공개 에셋 |
| 기타 오브젝트 및 장식 | 20~30 | OpenAI / 공개 에셋 |
| 효과 텍스처 | 5~10 | OpenAI / 공개 에셋 |
| 프로그래밍 기반 효과 | 8~12 | Phaser |

이벤트 종류 및 구성원 수가 확정되면
최종 에셋 제작 수량을 조정한다.

## 13. 구축 순서

### Phase 1. Visual Prototype

- ChatGPT로 Style Guide 제작
- 대표 캐릭터 초상화 1개 제작
- 표정 변형 6종 검증
- 정적 캐릭터 스프라이트 제작
- PixelLab으로 idle 및 talk 애니메이션 제작
- 대표 회의 배경 제작
- 대표 이벤트 이미지 제작
- Phaser 시각 효과 제작
- 실제 게임 화면에서 합성 검증

### Phase 2. Asset Pipeline

- 에셋 명세 Schema 정의
- Asset CLI 구현
- OpenAI Image Provider 구현
- 이미지 생성 및 편집 API 연동
- 수동 이미지 Import 구현
- PixelLab Sprite Sheet Import 구현
- 이미지 정규화 구현
- 기술 규격 검증 구현
- Texture Atlas 생성 구현
- Asset Manifest 생성 구현

### Phase 3. Asset Studio

- 에셋 갤러리 구현
- 프롬프트 템플릿 관리
- 이미지 생성 인터페이스
- Reference Image 관리
- 애니메이션 Preview 구현
- 승인 및 반려 기능
- 게임 화면 합성 Preview 구현

### Phase 4. Mass Production

- 전체 캐릭터 초상화 제작
- OpenAI API 기반 표정 변형 일괄 생성
- PixelLab 기반 애니메이션 제작
- 추가 배경 및 이벤트 이미지 생성
- 기타 에셋 생성 및 확보
- 라이선스 검증

### Phase 5. Integration & CI/CD

- Phaser Asset Loader 구현
- React 에셋 컴포넌트 구현
- 게임 상태와 애니메이션 연동
- 시각 효과 연동
- 반응형 레이아웃 검증
- 로딩 및 성능 최적화
- Vitest 기반 파이프라인 테스트
- Playwright 시각적 회귀 테스트
- AWS 배포 파이프라인 연동

CI/CD에서는 승인된 에셋의 빌드 및 검증만 수행한다.
AI 이미지 생성 작업은 CI/CD와 분리한다.

---

# Appendix A. 공개 에셋 라이브러리

공개 에셋은 AI 기반 제작 파이프라인의 보조 수단으로 사용한다.

게임 전체의 아트 스타일을 해치지 않는 범위에서 활용한다.

## A.1 Ninja Adventure Asset Pack

- URL: https://pixel-boy.itch.io/ninja-adventure-asset-pack
- GitHub: https://github.com/pixel-boy/NinjaAdventure
- License: CC0 1.0
- 상업적 이용: 가능
- 저작자 표시: 필수 아님
- 스타일: 16 × 16 Top-down Pixel Art

포함 에셋:

- 캐릭터
- 캐릭터 초상화
- 캐릭터 애니메이션
- 환경 Tileset
- 아이템
- UI
- VFX

활용:

- 초기 프로토타입
- 스프라이트 Reference
- 범용 환경 오브젝트
- 애니메이션 Reference
- 파티클 및 효과

판타지 및 닌자 테마가 게임 세계관과 맞지 않는 경우
범용 에셋만 선별하여 사용한다.

## A.2 Kenney Roguelike Characters

- URL: https://kenney.nl/assets/roguelike-characters
- License: CC0 1.0
- 상업적 이용: 가능
- 저작자 표시: 필수 아님

활용:

- 초기 캐릭터 Prototype
- 정적 캐릭터 스프라이트
- Placeholder

## A.3 Kenney Roguelike Modern City

- URL: https://kenney.nl/assets/roguelike-modern-city
- License: CC0 1.0
- 상업적 이용: 가능
- 저작자 표시: 필수 아님

활용:

- 현대적인 도시 환경
- 건물 및 도로
- 생존 거점용 환경 오브젝트

## A.4 Kenney Roguelike Indoors

- URL: https://kenney.nl/assets/roguelike-indoors
- License: CC0 1.0
- 상업적 이용: 가능
- 저작자 표시: 필수 아님

활용:

- 회의 공간
- 가구
- 실내 환경 오브젝트

## A.5 Kenney Particle Pack

- URL: https://kenney.nl/assets/particle-pack
- License: CC0 1.0
- 상업적 이용: 가능
- 저작자 표시: 필수 아님

활용:

- 연기
- 불꽃
- 먼지
- 빛
- Phaser Particle Emitter용 텍스처

픽셀 아트 전용 팩은 아니므로
사용 전에 스타일 및 크기를 정규화한다.

## A.6 Liberated Pixel Cup (LPC)

- URL: https://opengameart.org/lpc-art-entries
- License: CC BY-SA 3.0 / GPL 3.0
- 상업적 이용: 라이선스 조건 충족 시 가능

활용:

- 캐릭터
- 의상
- 환경
- 아이템
- 애니메이션 Reference

배포 및 파생 저작물 관련 조건을 검토해야 하므로
MVP에서는 CC0 에셋을 우선한다.

## A.7 Game-icons.net

- URL: https://game-icons.net
- License: 개별 아이콘 라이선스 확인

활용:

- 자원 아이콘
- 상태 아이콘
- 정책 아이콘
- 행동 아이콘
- 이벤트 심볼

## A.8 에셋 검색 플랫폼

| 플랫폼 | URL | 비고 |
|---|---|---|
| Kenney | https://kenney.nl/assets | CC0 중심 |
| OpenGameArt | https://opengameart.org | 개별 라이선스 확인 |
| itch.io | https://itch.io/game-assets | 무료 및 유료 혼재 |
| Game-icons | https://game-icons.net | 게임용 아이콘 |

무료 에셋이 반드시 오픈 라이선스 에셋인 것은 아니다.

## A.9 라이선스 관리 정책

우선순위:

1. CC0 1.0
2. CC BY
3. 기타 상업적 이용 및 배포 가능 라이선스
4. 별도의 검토가 필요한 CC BY-SA 및 GPL

외부 에셋의 라이선스 정보는 별도로 기록한다.

```yaml
id: external_ninja_adventure
name: Ninja Adventure Asset Pack
author: Pixel-Boy and AAA
source: https://pixel-boy.itch.io/ninja-adventure-asset-pack
license: CC0-1.0
commercial_use: true
attribution_required: false
license_file: licenses/ninja_adventure.txt
```

AI 생성 에셋은 다음 정보를 기록한다.

- 생성 서비스
- 생성 모델
- 생성 일시
- 프롬프트
- Reference Image 출처
- 생성 서비스 이용 조건
- 원본 파일 Hash

AI 생성 결과물의 이용 가능 여부는
생성 서비스의 이용 조건 및 입력 이미지의 권리를 고려한다.

---

# Appendix B. 도구 및 기술 문서

## B.1 주력 AI 제작 도구

### ChatGPT

- URL: https://chatgpt.com/
- 용도: 컨셉 제작, Reference 제작, 이미지 생성 및 편집

### OpenAI Image API

- URL: https://developers.openai.com/api/docs/guides/image-generation
- 가격: https://openai.com/api/pricing/
- 용도: 이미지 생성 및 편집 자동화
- 과금: ChatGPT 구독과 별도

### PixelLab

- URL: https://www.pixellab.ai/
- Docs: https://www.pixellab.ai/docs
- Animate with Text:
  https://www.pixellab.ai/docs/tools/animate-with-text-new
- 용도: 움직이는 스프라이트 생성
- 무료 플랜: 지원
- MVP: 무료 플랜 및 수동 Import 우선
- API 자동화: 필요 시 도입

## B.2 후처리 및 편집 도구

- Sharp: https://sharp.pixelplumbing.com/
- Piskel: https://www.piskelapp.com/
- Tiled: https://www.mapeditor.org/

## B.3 게임 런타임 및 테스트

- Phaser: https://phaser.io/
- React: https://react.dev/
- Zod: https://zod.dev/
- Vitest: https://vitest.dev/
- Playwright: https://playwright.dev/

---

# Appendix C. 최종 제작 전략

| 구분 | 제작 전략 |
|---|---|
| 아트 디렉션 | ChatGPT |
| Style Guide | ChatGPT |
| 캐릭터 초상화 | ChatGPT / OpenAI API |
| 캐릭터 표정 변형 | OpenAI API |
| 게임 배경 | ChatGPT / OpenAI API |
| 이벤트 이미지 | ChatGPT / OpenAI API |
| 정적 스프라이트 | ChatGPT / OpenAI API |
| 움직이는 스프라이트 | PixelLab |
| 효과 텍스처 | ChatGPT / OpenAI API |
| 실시간 시각 효과 | Phaser |
| 기타 에셋 | ChatGPT / OpenAI API |
| 공개 에셋 | 보조적으로 활용 |
| 이미지 후처리 | Sharp + TypeScript |
| 제작 자동화 | Asset CLI |
| 제작 및 검수 인터페이스 | Asset Studio |
| 런타임 | Phaser + React |

ChatGPT 및 OpenAI API를 주력으로 사용하고,
움직이는 스프라이트 제작에만 PixelLab을 사용한다.

에셋 제작 담당자는 미술 및 이미지 편집 기술 없이
요구사항 정의, AI 생성, 후보 선택, 검수 및 승인을 수행한다.

전체 에셋을 일괄 제작하기 전에
대표 캐릭터, 배경, 애니메이션을 실제 게임 화면에 통합하여
시각적 완성도와 제작 파이프라인의 유효성을 검증한다.