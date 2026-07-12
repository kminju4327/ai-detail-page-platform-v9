const clean = (value) => String(value ?? "").trim();

const INTENT_RULES = [
  ["hero", /첫|히어로|메인|핵심|주목|도입|선택 기준/i],
  ["amount", /함량|EPA|DHA|수치|순도|성분량|기능성 성분/i],
  ["shipping", /포장|배송|유통|완충|신선 배송/i],
  ["ingredient", /원료|출처|원산지|형태|산지|재배 환경/i],
  ["formula", /배합|구성|함께|부원료|포뮬러|품종|맛의 특징|당도|식감/i],
  ["quality", /품질|제조|검사|인증|안전|신뢰|선별|수확/i],
  ["usage", /섭취|사용|보관|활용|조리|먹는 법/i],
  ["comparison", /비교|차이|기준|고르는|선택/i],
  ["closing", /마무리|최종|결정|CTA|선택을 위한/i],
];

export function inferIntent(section = {}, index = 0) {
  const title = clean(section.title);
  const description = clean(section.description || section.body || section.purpose);
  const joined = `${title} ${description}`;

  for (const [intent, pattern] of INTENT_RULES) {
    if (pattern.test(joined)) return intent;
  }

  if (index === 0) return "hero";
  return "information";
}

function requiredFlow(profile = {}) {
  if (profile.isFresh) return ["hero", "ingredient", "formula", "quality", "shipping", "usage", "closing"];
  if (profile.isOmega3) return ["hero", "amount", "ingredient", "quality", "usage", "closing"];
  if (profile.isBerberine) return ["hero", "ingredient", "formula", "quality", "usage", "closing"];
  if (profile.isRedGinseng) return ["hero", "ingredient", "quality", "usage", "closing"];
  return ["hero", "ingredient", "quality", "usage", "closing"];
}

function defaultMessage(type, profile = {}) {
  const fresh = profile.isFresh;
  const messages = {
    hero: fresh ? "산지에서 시작되는 맛" : "제품 선택의 핵심 기준",
    amount: profile.isOmega3 ? "기능성 성분 함량" : "함량과 수치 정보",
    ingredient: fresh ? "산지와 재배 환경" : "원료 정보",
    formula: fresh ? "품종과 맛의 특징" : "배합 구성",
    quality: fresh ? "수확·선별 기준" : "품질 관리",
    shipping: "포장·배송",
    usage: fresh ? "보관 방법" : "섭취 방법",
    closing: "선택을 위한 최종 정리",
  };
  return messages[type] || "제품 정보";
}

/**
 * Story Flow Lock
 * 1) AI 설계의 pageStructure 순서를 우선 보존한다.
 * 2) 제품군별 필수 섹션이 빠졌을 때만 알맞은 위치에 보충한다.
 * 3) Renderer는 이 배열의 순서를 변경하거나 섹션을 삭제하지 않는다.
 */
export function createSectionIntents(pageDesign = {}, profile = {}) {
  const structure = Array.isArray(pageDesign.pageStructure)
    ? pageDesign.pageStructure.filter(Boolean)
    : [];

  const original = structure.map((section, index) => ({
    id: section.id || `intent_${index + 1}`,
    order: index,
    type: inferIntent(section, index),
    goal: clean(section.description || section.purpose),
    message: clean(section.title),
    source: section,
    locked: true,
    synthesized: false,
  }));

  const flow = requiredFlow(profile);
  const byType = new Map();
  for (const intent of original) {
    if (!byType.has(intent.type)) byType.set(intent.type, intent);
  }

  const locked = [];
  for (const type of flow) {
    const existing = byType.get(type);
    if (existing) {
      locked.push(existing);
    } else {
      locked.push({
        id: `required_${type}`,
        order: locked.length,
        type,
        goal: "",
        message: defaultMessage(type, profile),
        source: {},
        locked: true,
        synthesized: true,
      });
    }
  }

  // AI 설계에만 존재하는 추가 섹션은 closing 직전에 원래 순서대로 보존한다.
  const used = new Set(locked.filter((item) => !item.synthesized).map((item) => item.id));
  const extras = original.filter((item) => !used.has(item.id) && item.type !== "hero" && item.type !== "closing");
  const closingIndex = locked.findIndex((item) => item.type === "closing");
  if (extras.length && closingIndex >= 0) locked.splice(closingIndex, 0, ...extras);

  return locked.map((intent, index) => ({ ...intent, order: index }));
}
