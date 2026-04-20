/* =============================================
   레시피 검색기 — app.js
   기능: 검색·번역·필터·팝업·즐겨찾기·링크복사
   ============================================= */

// ─────────────────────────────────────────────
//  상수: API 주소
// ─────────────────────────────────────────────

// TheMealDB 레시피 검색 주소 (이름으로 검색)
const SEARCH_URL = 'https://www.themealdb.com/api/json/v1/1/search.php?s=';

// TheMealDB 재료 검색 주소 (재료명으로 검색, 기본 정보만 반환)
const INGREDIENT_URL = 'https://www.themealdb.com/api/json/v1/1/filter.php?i=';

// TheMealDB 상세 조회 주소 (ID로 전체 데이터 가져오기)
const DETAIL_URL = 'https://www.themealdb.com/api/json/v1/1/lookup.php?i=';

// MyMemory 번역 API (무료, API 키 불필요)
const TRANSLATE_URL = 'https://api.mymemory.translated.net/get';

// localStorage에 필터 값을 저장할 때 쓰는 키
const FILTER_STORAGE_KEY = 'recipe-diet-filter';

// localStorage에 즐겨찾기 목록을 저장할 때 쓰는 키
const FAVORITES_STORAGE_KEY = 'recipe-favorites';

// ─────────────────────────────────────────────
//  한국어 → 영어 음식 사전
//  번역 API 호출 전에 이 사전을 먼저 확인해서
//  자주 쓰는 단어는 즉시 변환 (속도 ↑, 요청 수 ↓)
// ─────────────────────────────────────────────
const KO_EN_FOOD_DICT = {
  // 육류
  '닭': 'chicken',
  '닭고기': 'chicken',
  '소고기': 'beef',
  '쇠고기': 'beef',
  '돼지고기': 'pork',
  '돼지': 'pork',
  '양고기': 'lamb',
  '오리고기': 'duck',
  '오리': 'duck',
  // 해산물
  '생선': 'fish',
  '연어': 'salmon',
  '참치': 'tuna',
  '새우': 'shrimp',
  '게': 'crab',
  '오징어': 'squid',
  '문어': 'octopus',
  '조개': 'clam',
  // 채소
  '감자': 'potato',
  '고구마': 'sweet potato',
  '토마토': 'tomato',
  '양파': 'onion',
  '마늘': 'garlic',
  '당근': 'carrot',
  '버섯': 'mushroom',
  '시금치': 'spinach',
  '브로콜리': 'broccoli',
  '양배추': 'cabbage',
  '오이': 'cucumber',
  '가지': 'eggplant',
  '호박': 'pumpkin',
  '파': 'green onion',
  '무': 'radish',
  '콩': 'bean',
  '두부': 'tofu',
  '옥수수': 'corn',
  // 과일
  '사과': 'apple',
  '바나나': 'banana',
  '딸기': 'strawberry',
  '레몬': 'lemon',
  '오렌지': 'orange',
  '아보카도': 'avocado',
  '망고': 'mango',
  // 유제품 / 기타 재료
  '계란': 'egg',
  '달걀': 'egg',
  '치즈': 'cheese',
  '버터': 'butter',
  '우유': 'milk',
  '크림': 'cream',
  '밀가루': 'flour',
  '설탕': 'sugar',
  '소금': 'salt',
  '올리브': 'olive',
  '쌀': 'rice',
  // 음식 이름
  '파스타': 'pasta',
  '스파게티': 'spaghetti',
  '피자': 'pizza',
  '버거': 'burger',
  '햄버거': 'hamburger',
  '카레': 'curry',
  '수프': 'soup',
  '스프': 'soup',
  '샐러드': 'salad',
  '케이크': 'cake',
  '쿠키': 'cookie',
  '초콜릿': 'chocolate',
  '빵': 'bread',
  '국수': 'noodles',
  '라면': 'noodles',
  '볶음밥': 'fried rice',
  '비빔밥': 'bibimbap',
  '김치': 'kimchi',
  '된장': 'miso',
  '떡': 'rice cake',
  '삼겹살': 'pork belly',
  '갈비': 'ribs',
  '불고기': 'bulgogi',
};

// ─────────────────────────────────────────────
//  전역 상태
// ─────────────────────────────────────────────
let debounceTimer = null;   // 자동검색 타이머
let currentTab = 'search';  // 현재 활성 탭
let allMeals = [];          // 검색 결과 전체 (필터링 전 원본)

// ─────────────────────────────────────────────
//  초기화: DOM 준비 완료 후 이벤트 연결
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {

  const searchInput = document.getElementById('search-input');
  const searchBtn   = document.getElementById('search-btn');

  // ① 타이핑 멈춤 감지 → 0.3초 후 자동 검색 (디바운스)
  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer); // 이전 타이머 취소

    const query = searchInput.value.trim();
    if (!query) {
      // 입력이 비었을 때 결과 초기화
      showStatusMsg('검색어를 입력하고 레시피를 찾아보세요.');
      clearCardsGrid();
      return;
    }

    // 0.3초 뒤에 검색 실행
    debounceTimer = setTimeout(() => {
      runSearch(query);
    }, 300);
  });

  // ② 검색 버튼 클릭 → 즉시 검색
  searchBtn.addEventListener('click', () => {
    clearTimeout(debounceTimer);
    const query = searchInput.value.trim();
    if (query) runSearch(query);
  });

  // ③ 엔터키 → 즉시 검색
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      clearTimeout(debounceTimer);
      const query = searchInput.value.trim();
      if (query) runSearch(query);
    }
  });

  // 탭 전환 버튼
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // 식단 필터 변경 → 필터 적용 + localStorage 저장
  document.getElementById('diet-filter').addEventListener('change', (e) => {
    onFilterChange(e.target.value);
  });

  // 페이지 로드 시 저장된 필터 값 복원
  restoreSavedFilter();

  // 모달 닫기: 상단 X 버튼
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);

  // 모달 닫기: 어두운 배경(오버레이) 클릭
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  // 모달 닫기: ESC 키
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
});

// ─────────────────────────────────────────────
//  검색 실행 흐름
//  입력값 → 번역 → 이름 검색 → (없으면) 재료 검색 → 카드 렌더링
// ─────────────────────────────────────────────
async function runSearch(rawQuery) {
  switchTab('search');
  showLoading();
  showStatusMsg('');
  clearCardsGrid();

  try {
    // 한국어가 포함되어 있으면 영어로 번역
    const englishQuery = await translateKorean(rawQuery);

    // 1순위: 이름으로 검색
    let meals = await fetchRecipesByName(englishQuery);

    // 2순위: 이름 검색 결과가 없으면 재료로 검색
    if (meals.length === 0) {
      showStatusMsg('이름 검색 결과가 없어 재료로 재검색 중...');
      const basicList = await fetchRecipesByIngredient(englishQuery);

      if (basicList.length > 0) {
        // 재료 검색 결과는 기본 정보만 있으므로 상세 조회 (최대 20개)
        const detailRequests = basicList
          .slice(0, 20)
          .map((m) => fetchRecipeDetail(m.idMeal));
        meals = (await Promise.all(detailRequests)).filter(Boolean);
      }
    }

    hideLoading();

    if (meals.length === 0) {
      allMeals = [];
      showStatusMsg('검색 결과가 없습니다 😅');
    } else {
      allMeals = meals;
      const currentFilter = document.getElementById('diet-filter').value;
      const filtered = filterMeals(allMeals, currentFilter);
      renderRecipeCards(filtered);
      if (filtered.length === 0) {
        showStatusMsg('현재 필터에 맞는 레시피가 없습니다 😅');
      }
    }

  } catch (err) {
    hideLoading();
    showStatusMsg('검색 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    console.error('검색 오류:', err);
  }
}

// ─────────────────────────────────────────────
//  번역: 한국어 → 영어
//  1순위: 로컬 사전 (즉시 반환)
//  2순위: MyMemory 번역 API (무료, API 키 불필요)
// ─────────────────────────────────────────────
async function translateKorean(text) {
  // 한글 문자(가-힣)가 없으면 번역 불필요
  const hasKorean = /[\uAC00-\uD7A3]/.test(text);
  if (!hasKorean) return text;

  // 1순위: 로컬 사전에서 먼저 찾기
  const lowerText = text.trim();
  if (KO_EN_FOOD_DICT[lowerText]) {
    return KO_EN_FOOD_DICT[lowerText];
  }

  // 2순위: MyMemory API로 번역 (API 키 불필요)
  try {
    const url = `${TRANSLATE_URL}?q=${encodeURIComponent(text)}&langpair=ko|en`;
    const res  = await fetch(url);
    const data = await res.json();
    const translated = data.responseData?.translatedText;

    // 번역 결과가 유효하면 사용, 아니면 원문 그대로 검색
    if (translated && translated !== 'NULL' && translated.trim() !== '') {
      return translated;
    }
  } catch {
    // 번역 API 실패 시 원문으로 검색
  }

  return text;
}

// ─────────────────────────────────────────────
//  API: 이름으로 레시피 검색 (전체 데이터 반환)
// ─────────────────────────────────────────────
async function fetchRecipesByName(keyword) {
  const res  = await fetch(SEARCH_URL + encodeURIComponent(keyword));
  const data = await res.json();
  return data.meals || [];
}

// ─────────────────────────────────────────────
//  API: 재료로 레시피 검색
//  반환값: idMeal, strMeal, strMealThumb만 포함 (상세 데이터 없음)
// ─────────────────────────────────────────────
async function fetchRecipesByIngredient(ingredient) {
  const res  = await fetch(INGREDIENT_URL + encodeURIComponent(ingredient));
  const data = await res.json();
  return data.meals || [];
}

// ─────────────────────────────────────────────
//  API: 레시피 ID로 상세 정보 조회
//  재료 검색 결과의 상세 데이터를 채울 때 사용
// ─────────────────────────────────────────────
async function fetchRecipeDetail(mealId) {
  const res  = await fetch(DETAIL_URL + mealId);
  const data = await res.json();
  return data.meals ? data.meals[0] : null;
}

// ─────────────────────────────────────────────
//  카드 렌더링: 레시피 목록을 카드 그리드에 표시
//  카드마다 사진 + 레시피 이름 포함
// ─────────────────────────────────────────────
function renderRecipeCards(meals) {
  const grid = document.getElementById('cards-grid');

  meals.forEach((meal) => {
    const card = createCard(meal);
    grid.appendChild(card);
  });
}

// ─────────────────────────────────────────────
//  카드 DOM 요소 생성
// ─────────────────────────────────────────────
function createCard(meal) {
  const card = document.createElement('div');
  card.className = 'recipe-card';
  card.dataset.mealId = meal.idMeal; // 배지 동적 갱신에 사용

  // 이미 즐겨찾기에 저장된 레시피면 별 배지 표시
  const favBadge = isFavorite(meal.idMeal)
    ? '<span class="card-fav-badge" title="즐겨찾기 저장됨">⭐</span>'
    : '';

  card.innerHTML = `
    <div class="card-img-wrap">
      <img
        class="recipe-card-img"
        src="${meal.strMealThumb}"
        alt="${meal.strMeal}"
        loading="lazy"
      >
      ${favBadge}
    </div>
    <div class="recipe-card-body">
      <p class="recipe-card-name">${meal.strMeal}</p>
    </div>
  `;

  // 카드 클릭 → 상세 팝업 열기
  card.addEventListener('click', () => openModal(meal.idMeal));

  return card;
}

// ─────────────────────────────────────────────
//  로딩 표시 / 숨김
// ─────────────────────────────────────────────
function showLoading() {
  document.getElementById('loading').classList.remove('loading-hidden');
}

function hideLoading() {
  document.getElementById('loading').classList.add('loading-hidden');
}

// ─────────────────────────────────────────────
//  상태 메시지 설정 (안내 / 오류 / 빈 결과)
// ─────────────────────────────────────────────
function showStatusMsg(msg) {
  document.getElementById('status-msg').textContent = msg;
}

// ─────────────────────────────────────────────
//  카드 그리드 초기화
// ─────────────────────────────────────────────
function clearCardsGrid() {
  document.getElementById('cards-grid').innerHTML = '';
}

// ─────────────────────────────────────────────
//  모달 열기: 레시피 ID로 상세 정보를 가져와서 팝업 표시
// ─────────────────────────────────────────────
async function openModal(mealId) {
  // 모달을 먼저 열고, 내용 로딩 중 임시 메시지 표시
  showModal();
  document.getElementById('modal-content').innerHTML =
    '<p class="status-msg">불러오는 중...</p>';

  try {
    const meal = await fetchRecipeDetail(mealId);

    if (!meal) throw new Error('데이터 없음');
    renderModalContent(meal);

  } catch (err) {
    document.getElementById('modal-content').innerHTML =
      '<p class="status-msg">레시피 정보를 불러올 수 없습니다.</p>';
    console.error('모달 로딩 오류:', err);
  }
}

// ─────────────────────────────────────────────
//  모달 콘텐츠 렌더링
//  사진 / 이름 / 재료 표 / 조리법 / 버튼 포함
// ─────────────────────────────────────────────
function renderModalContent(meal) {
  const ingredients = extractIngredients(meal);

  // 재료 표 행 HTML 생성
  const ingredientRowsHTML = ingredients.map((item) => `
    <tr>
      <td>${item.name}</td>
      <td class="ingredient-measure">${item.measure}</td>
    </tr>
  `).join('');

  document.getElementById('modal-content').innerHTML = `
    <img
      class="modal-img"
      src="${meal.strMealThumb}"
      alt="${meal.strMeal}"
    >

    <h2 class="modal-title">${meal.strMeal}</h2>

    <p class="modal-meta">
      ${meal.strCategory ? `🍽 ${meal.strCategory}` : ''}
      ${meal.strArea    ? ` &nbsp;|&nbsp; 🌍 ${meal.strArea}` : ''}
    </p>

    <h3 class="modal-section-title">재료</h3>
    <table class="ingredients-table">
      <thead>
        <tr><th>재료</th><th>분량</th></tr>
      </thead>
      <tbody>${ingredientRowsHTML}</tbody>
    </table>

    <h3 class="modal-section-title">조리법</h3>
    <p class="modal-instructions">${meal.strInstructions || '조리법 정보가 없습니다.'}</p>

    <div class="modal-actions">
      <button
        class="btn-save ${isFavorite(meal.idMeal) ? 'btn-save-saved' : ''}"
        id="modal-save-btn"
      >
        ${isFavorite(meal.idMeal) ? '⭐ 저장됨' : '⭐ 저장'}
      </button>
      <button class="btn-copy-link" id="modal-copy-btn">
        🔗 링크 복사
      </button>
      <button class="btn-modal-close" id="modal-action-close-btn">
        닫기
      </button>
    </div>
  `;

  // 닫기 버튼 이벤트 연결
  document.getElementById('modal-action-close-btn').addEventListener('click', closeModal);

  // 링크 복사 버튼 이벤트 연결
  document.getElementById('modal-copy-btn').addEventListener('click', () => {
    copyMealLink(meal.idMeal);
  });

  // 저장 버튼: 즐겨찾기 토글
  document.getElementById('modal-save-btn').addEventListener('click', () => {
    toggleFavorite(meal);
    // 버튼 텍스트·스타일을 저장 상태에 맞게 즉시 갱신
    const btn   = document.getElementById('modal-save-btn');
    const saved = isFavorite(meal.idMeal);
    btn.textContent = saved ? '⭐ 저장됨' : '⭐ 저장';
    btn.classList.toggle('btn-save-saved', saved);
  });
}

// ─────────────────────────────────────────────
//  재료 추출: strIngredient1~20 + strMeasure1~20 파싱
//  값이 없거나 빈 문자열인 항목은 건너뜀
// ─────────────────────────────────────────────
function extractIngredients(meal) {
  const result = [];
  for (let i = 1; i <= 20; i++) {
    const name    = (meal[`strIngredient${i}`] || '').trim();
    const measure = (meal[`strMeasure${i}`]    || '').trim();
    if (name) result.push({ name, measure });
  }
  return result;
}

// ─────────────────────────────────────────────
//  모달 표시 / 숨김
// ─────────────────────────────────────────────
function showModal() {
  document.getElementById('modal-overlay').classList.remove('modal-overlay-hidden');
  document.body.style.overflow = 'hidden'; // 배경 스크롤 잠금
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('modal-overlay-hidden');
  document.body.style.overflow = ''; // 배경 스크롤 복원
}

// ─────────────────────────────────────────────
//  필터 변경: select 값이 바뀔 때 호출
//  선택 값을 localStorage에 저장하고 카드 재렌더링
// ─────────────────────────────────────────────
function onFilterChange(filterValue) {
  // 선택한 필터를 localStorage에 저장 (새로고침 후에도 유지)
  localStorage.setItem(FILTER_STORAGE_KEY, filterValue);

  // 검색 결과가 없으면 아무것도 하지 않음
  if (allMeals.length === 0) return;

  clearCardsGrid();
  const filtered = filterMeals(allMeals, filterValue);

  if (filtered.length === 0) {
    showStatusMsg('현재 필터에 맞는 레시피가 없습니다 😅');
  } else {
    showStatusMsg('');
    renderRecipeCards(filtered);
  }
}

// ─────────────────────────────────────────────
//  필터 로직: strCategory와 strTags 기준으로 분류
//  TheMealDB는 Vegan 전용 카테고리가 없으므로 태그로 판단
// ─────────────────────────────────────────────
function filterMeals(meals, filterValue) {
  if (filterValue === 'all') return meals;

  return meals.filter((meal) => {
    const category = (meal.strCategory || '').toLowerCase();
    const tags     = (meal.strTags     || '').toLowerCase();

    if (filterValue === 'vegetarian') {
      // 카테고리가 Vegetarian이거나 태그에 Vegetarian 포함
      return category === 'vegetarian' || tags.includes('vegetarian');
    }
    if (filterValue === 'vegan') {
      // 태그에 Vegan 포함 (Vegetarian 카테고리와 별도로 체크)
      return tags.includes('vegan');
    }
    return true;
  });
}

// ─────────────────────────────────────────────
//  필터 복원: 페이지 로드 시 저장된 필터 값을 select에 반영
// ─────────────────────────────────────────────
function restoreSavedFilter() {
  const saved = localStorage.getItem(FILTER_STORAGE_KEY);
  if (!saved) return;

  const select = document.getElementById('diet-filter');
  // 저장된 값이 select의 option에 존재하면 적용
  if ([...select.options].some((opt) => opt.value === saved)) {
    select.value = saved;
  }
}

// ─────────────────────────────────────────────
//  탭 전환: 검색 ↔ 즐겨찾기
// ─────────────────────────────────────────────
function switchTab(tabName) {
  currentTab = tabName;

  // 탭 버튼 활성 표시 업데이트
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('tab-btn-active', btn.dataset.tab === tabName);
  });

  const searchSection   = document.getElementById('search-section');
  const favSection      = document.getElementById('favorites-section');
  const controlsBar     = document.getElementById('controls-bar');

  if (tabName === 'search') {
    searchSection.classList.remove('section-hidden');
    favSection.classList.add('section-hidden');
    controlsBar.style.display = '';
  } else {
    searchSection.classList.add('section-hidden');
    favSection.classList.remove('section-hidden');
    controlsBar.style.display = 'none';
    renderFavoritesTab(); // 즐겨찾기 목록 렌더링
  }
}

// ─────────────────────────────────────────────
//  즐겨찾기 탭 렌더링
//  저장된 목록을 카드 형태로 표시, 없으면 안내 메시지
// ─────────────────────────────────────────────
function renderFavoritesTab() {
  const favorites = loadFavorites();
  const grid      = document.getElementById('favorites-grid');
  const statusEl  = document.getElementById('favorites-status');

  grid.innerHTML = '';

  if (favorites.length === 0) {
    statusEl.textContent = '아직 저장된 즐겨찾기가 없습니다.\n레시피 카드를 열어 ⭐ 저장을 눌러보세요.';
    return;
  }

  statusEl.textContent = '';

  // 검색 결과와 동일한 createCard 함수로 카드 생성
  favorites.forEach((meal) => {
    grid.appendChild(createCard(meal));
  });
}

// ─────────────────────────────────────────────
//  즐겨찾기 토글: 저장되어 있으면 제거, 없으면 추가
// ─────────────────────────────────────────────
function toggleFavorite(meal) {
  if (isFavorite(meal.idMeal)) {
    removeFavorite(meal.idMeal);
  } else {
    saveFavorite(meal);
  }
  // 검색 결과 카드의 별 배지 즉시 갱신
  updateCardFavBadge(meal.idMeal);
  // 즐겨찾기 탭이 열려 있으면 목록 즉시 갱신
  if (currentTab === 'favorites') renderFavoritesTab();
}

// ─────────────────────────────────────────────
//  카드 즐겨찾기 배지 갱신
//  팝업에서 저장/해제 시 검색 결과 카드의 별 표시를 즉시 반영
// ─────────────────────────────────────────────
function updateCardFavBadge(mealId) {
  // data-meal-id 속성으로 해당 카드를 찾음
  const card = document.querySelector(`.recipe-card[data-meal-id="${mealId}"]`);
  if (!card) return;

  const imgWrap      = card.querySelector('.card-img-wrap');
  const existingBadge = card.querySelector('.card-fav-badge');
  const saved        = isFavorite(mealId);

  if (saved && !existingBadge) {
    // 저장됨 → 배지 추가
    const badge = document.createElement('span');
    badge.className = 'card-fav-badge';
    badge.title     = '즐겨찾기 저장됨';
    badge.textContent = '⭐';
    imgWrap.appendChild(badge);
  } else if (!saved && existingBadge) {
    // 저장 해제 → 배지 제거
    existingBadge.remove();
  }
}

// ─────────────────────────────────────────────
//  localStorage: 즐겨찾기 추가 (중복 방지)
// ─────────────────────────────────────────────
function saveFavorite(meal) {
  const favorites = loadFavorites();
  // 이미 저장된 ID가 없을 때만 추가
  if (!favorites.some((m) => m.idMeal === meal.idMeal)) {
    favorites.push(meal);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  }
}

// ─────────────────────────────────────────────
//  localStorage: 즐겨찾기 제거
// ─────────────────────────────────────────────
function removeFavorite(mealId) {
  const updated = loadFavorites().filter((m) => m.idMeal !== mealId);
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(updated));
}

// ─────────────────────────────────────────────
//  localStorage: 즐겨찾기 목록 불러오기
//  파싱 오류 시 빈 배열 반환
// ─────────────────────────────────────────────
function loadFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────
//  즐겨찾기 여부 확인
// ─────────────────────────────────────────────
function isFavorite(mealId) {
  return loadFavorites().some((m) => m.idMeal === mealId);
}

// ─────────────────────────────────────────────
//  링크 복사: 클립보드에 MealDB URL을 저장하고 토스트 표시
//  Clipboard API 미지원 브라우저는 execCommand로 폴백
// ─────────────────────────────────────────────
async function copyMealLink(mealId) {
  const url = `https://www.themealdb.com/meal/${mealId}`;

  try {
    // 최신 브라우저: Clipboard API 사용
    await navigator.clipboard.writeText(url);
  } catch {
    // 구형 브라우저 폴백: 임시 textarea 선택 후 복사
    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.style.position = 'fixed';
    textarea.style.opacity  = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }

  showToast('링크가 복사되었습니다! 📋');
}

// ─────────────────────────────────────────────
//  토스트 메시지: 화면 아래에 메시지를 2초간 표시
//  연속 호출 시에도 슬라이드 애니메이션이 매번 재시작되도록
//  display:none → reflow → display:block 순서로 강제 재생
// ─────────────────────────────────────────────
function showToast(message) {
  const toast = document.getElementById('toast');

  // 이전 타이머가 있으면 취소 (연속 클릭 대응)
  if (toast._hideTimer) clearTimeout(toast._hideTimer);

  // 애니메이션 재시작: 일단 숨겼다가 reflow 후 다시 표시
  toast.classList.add('toast-hidden');
  toast.textContent = message;
  void toast.offsetWidth; // reflow를 강제해서 animation이 처음부터 재생되게 함
  toast.classList.remove('toast-hidden');

  // 2초 후 자동으로 숨김
  toast._hideTimer = setTimeout(() => {
    toast.classList.add('toast-hidden');
    toast._hideTimer = null;
  }, 2000);
}
