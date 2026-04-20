# 레시피 검색 웹앱 (Recipe Search Web App)

## 프로젝트 개요

TheMealDB 무료 API를 활용한 레시피 검색 웹앱. 순수 HTML/CSS/JavaScript로만 구현하며, 외부 라이브러리나 프레임워크는 사용하지 않는다.

## 기술 스택

- **HTML5** — 마크업
- **CSS3** — 스타일링 (Flexbox/Grid 활용)
- **Vanilla JavaScript (ES6+)** — 기능 구현
- **TheMealDB API** — 레시피 데이터 출처
  - API 문서: https://www.themealdb.com/api.php
  - 베이스 URL: `https://www.themealdb.com/api/json/v1/1/`

## 파일 구조

```
레시피앱/
├── CLAUDE.md
└── src/
    ├── index.html
    ├── css/
    │   └── style.css
    └── js/
        └── app.js
```

모든 소스 파일은 반드시 `src/` 폴더 안에 생성한다.

## 기능 명세

### 1. 검색
- 검색창에서 레시피 이름 또는 재료 키워드로 검색
- 한국어 입력 시 영어로 자동 번역 후 API 호출
  - 번역 방법: `MyMemory` 무료 번역 API 사용 (`https://api.mymemory.translated.net/get?q=...&langpair=ko|en`)
- 검색 결과는 카드 형태로 표시

### 2. 결과 카드
- 레시피 사진 + 레시피 이름 표시
- 카드 클릭 시 상세 팝업 표시

### 3. 식단 필터
- 전체 / 채식(Vegetarian) / 완전채식(Vegan) 세 가지 필터 버튼
- 필터 기준: TheMealDB API의 `strCategory` 또는 `strTags` 필드 기반으로 클라이언트 사이드 필터링

### 4. 상세 팝업 (Modal)
팝업에 포함할 내용:
- 레시피 사진
- 재료 목록 (재료명 + 분량 테이블)
- 조리법 (단계별 텍스트)
- 즐겨찾기 저장 버튼
- 닫기 버튼

### 5. 즐겨찾기
- `localStorage`에 레시피 데이터 저장/삭제
- 즐겨찾기 탭에서 저장된 레시피 카드 모아보기
- 중복 저장 방지

## 코딩 규칙

### CSS
- 클래스 이름은 **영어 소문자 + 하이픈(-)** 사용
  - 예: `.search-bar`, `.recipe-card`, `.modal-overlay`, `.filter-btn`
- 전역 스타일은 파일 상단에 `:root` 변수로 색상/폰트 정의

### JavaScript
- 기능별로 함수를 분리해서 작성
- 주요 함수 분류 예시:

  | 분류 | 함수명 예시 |
  |------|-----------|
  | API 호출 | `fetchRecipes()`, `fetchRecipeDetail()` |
  | 번역 | `translateToEnglish()` |
  | 렌더링 | `renderCards()`, `renderModal()`, `renderFavorites()` |
  | 필터 | `applyFilter()` |
  | 즐겨찾기 | `saveFavorite()`, `removeFavorite()`, `loadFavorites()` |
  | 유틸리티 | `extractIngredients()`, `showModal()`, `closeModal()` |

- **모든 코드에 한국어 주석** 작성 (함수 목적, 주요 로직 설명)
- `async/await` 사용 (콜백 지양)
- DOM 조작은 `querySelector` / `querySelectorAll` 사용

### HTML
- 시맨틱 태그 활용 (`<header>`, `<main>`, `<section>`, `<nav>` 등)
- 모달은 `<div class="modal-overlay">` 구조로 구현
- 탭(검색결과 / 즐겨찾기) 전환은 JavaScript로 처리

## TheMealDB API 주요 엔드포인트

```
# 이름으로 검색
GET /search.php?s={keyword}

# 재료로 검색
GET /filter.php?i={ingredient}

# 레시피 상세 조회
GET /lookup.php?i={mealId}

# 카테고리 필터
GET /filter.php?c={category}
```

## 주의사항

- `fetch()` 호출 실패 시 사용자에게 오류 메시지 표시
- 검색 결과 없을 때 안내 메시지 표시
- 모달 외부 클릭 또는 ESC 키로 닫기 지원
- 즐겨찾기는 `localStorage` 키 `favorites`에 JSON 배열로 저장
