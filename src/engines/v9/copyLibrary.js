const compact = (values = []) => values
  .flat()
  .map((value) => String(value ?? "").trim())
  .filter((value) => value && value.toLowerCase() !== "null" && value.toLowerCase() !== "undefined");

function includesAny(text, words) {
  const normalized = String(text || "").toLowerCase();
  return words.some((word) => normalized.includes(word));
}

function hash(value) {
  return [...String(value || "")].reduce((acc, char) => ((acc * 31) + char.charCodeAt(0)) >>> 0, 7);
}

function pick(list, seed) {
  if (!Array.isArray(list) || !list.length) return null;
  return list[hash(seed) % list.length];
}

export function getProductProfile(product = {}) {
  const name = String(product.name || "제품").trim();
  const categories = `${product.mainCategory || ""} ${product.subCategory || ""} ${product.category || ""}`;
  const isOmega3 = includesAny(name, ["오메가3", "omega3", "omega-3"]);
  const isBerberine = includesAny(name, ["베르베린", "berberine"]);
  const isRedGinseng = includesAny(name, ["홍삼", "red ginseng"]);
  const isFresh = includesAny(categories, ["신선", "과일", "수산", "채소"]) || includesAny(name, ["사과", "배", "복숭아", "포도", "감귤", "딸기", "수박", "참외"]);

  return {
    name,
    isOmega3,
    isBerberine,
    isRedGinseng,
    isFresh,
    ingredient: product.ingredientName || "",
    epa: product.epa || "",
    dha: product.dha || "",
    purity: product.purity || "",
    actualAmount: product.actualAmount || "",
    daily: product.dailyIntake || product.intake || product.howToUse || "",
    certs: product.certs || "",
  };
}

function heroCopy(profile, sourceTitle = "") {
  const { name, isOmega3, isBerberine, isRedGinseng, isFresh } = profile;
  const seed = `${name}:${sourceTitle}`;

  if (isOmega3) return pick([
    { title: `${name}, 이름보다 함량부터 살펴보세요`, body: "비슷해 보이는 제품도 EPA·DHA 함량과 원료 정보, 품질 기준에 따라 선택 포인트는 달라집니다." },
    { title: "캡슐보다 먼저 봐야 할 숫자가 있습니다", body: `${name}를 비교할 때는 EPA·DHA 함량과 원료, 품질 관리 기준을 함께 살펴보는 것이 중요합니다.` },
    { title: "같은 오메가3라도 선택 기준은 다릅니다", body: "기능성 성분 함량부터 원료 형태, 품질과 섭취 기준까지 차근차근 비교해 보세요." },
  ], seed);

  if (isBerberine) return pick([
    { title: `${name}, 원료와 배합에서 차이가 시작됩니다`, body: "화려한 표현보다 어떤 원료를 사용했고 어떻게 구성했는지 차근차근 살펴보는 것이 먼저입니다." },
    { title: "원료가 다르면 선택도 달라집니다", body: `${name}는 원료의 출처와 배합 구성, 품질 정보를 함께 살펴볼 때 제품의 기준이 더 분명해집니다.` },
    { title: "배합을 보면 제품이 보입니다", body: "어떤 원료를 중심으로 어떻게 구성했는지 확인하면 제품의 방향과 차이를 더 쉽게 이해할 수 있습니다." },
  ], seed);

  if (isRedGinseng) return pick([
    { title: `${name}, 원산지와 제조 기준을 함께 보세요`, body: "원료의 출처와 제조 과정, 품질 관리 정보를 함께 살펴보면 제품의 기준이 더 선명해집니다." },
    { title: "좋은 홍삼은 원료의 시작부터 다릅니다", body: "원산지와 제조 방식, 품질 관리 기준을 따라가며 제품의 신뢰 근거를 살펴보세요." },
  ], seed);

  if (isFresh) return pick([
    { title: `${name}, 맛의 기준은 산지에서 시작됩니다`, body: "재배 환경과 품종, 수확·선별·보관 정보를 따라가면 신선함의 이유를 더 쉽게 이해할 수 있습니다." },
    { title: `좋은 ${name}는 산지에서 결정됩니다`, body: "어디에서 어떻게 자랐는지부터 품종과 선별, 배송과 보관까지 살펴보면 맛의 기준이 보입니다." },
    { title: "한입의 차이는 재배 환경에서 시작됩니다", body: `${name}의 산지와 품종, 수확 시기와 선별 기준을 따라가며 신선함의 이유를 확인해 보세요.` },
  ], seed);

  return {
    title: sourceTitle || `${name}, 선택 기준부터 분명하게`,
    body: "제품을 고를 때 필요한 핵심 정보를 순서대로 살펴볼 수 있도록 정리했습니다.",
  };
}

export function makeCopy(intent, profile, source = {}, index = 0) {
  const { name, isOmega3, isBerberine, isRedGinseng, isFresh } = profile;
  const sourceTitle = String(source?.message || source?.title || "").trim();

  if (intent === "hero") return heroCopy(profile, sourceTitle);

  if (intent === "amount") {
    if (isOmega3) {
      const values = compact([
        profile.epa ? `EPA ${profile.epa}mg` : null,
        profile.dha ? `DHA ${profile.dha}mg` : null,
      ]);
      return values.length
        ? { title: "캡슐 크기보다 EPA·DHA 함량", body: `${values.join(" · ")}으로 표시된 기능성 성분 함량을 한눈에 확인해 보세요.` }
        : { title: "캡슐 크기보다 EPA·DHA 함량", body: "오메가3는 캡슐 전체 중량이 아니라 제품에 표시된 EPA와 DHA의 합산량을 비교하는 것이 중요합니다." };
    }
    const numeric = compact([
      profile.purity ? `${profile.ingredient || "핵심 원료"} 순도 ${profile.purity}%` : null,
      profile.actualAmount ? `1일 기준 ${profile.actualAmount}mg` : null,
    ]);
    return numeric.length
      ? { title: "수치로 확인하는 핵심 기준", body: `${numeric.join(" · ")} 정보를 기준으로 제품의 구성을 더 명확하게 살펴볼 수 있습니다.` }
      : { title: "함량은 가장 객관적인 비교 기준입니다", body: "제품에 표시된 성분 함량과 기준량을 함께 살펴보면 제품 간 차이를 더 쉽게 비교할 수 있습니다." };
  }

  if (intent === "ingredient") {
    if (isOmega3) return { title: "같은 오메가3라도 원료는 다를 수 있습니다", body: "사용한 원료의 출처와 형태가 어떻게 표시되어 있는지 살펴보면 제품의 특징을 더 구체적으로 이해할 수 있습니다." };
    if (isBerberine) return { title: "베르베린의 시작은 원료입니다", body: "원료의 출처와 형태를 살펴보는 것이 제품의 구성과 차이를 이해하는 첫 단계입니다." };
    if (isRedGinseng) return { title: "원산지가 보여주는 원료의 기준", body: "홍삼의 원산지와 재배 정보를 살펴보면 제품이 어떤 원료에서 시작됐는지 더 분명하게 알 수 있습니다." };
    if (isFresh) return { title: "산지가 보여주는 맛과 신선함", body: "재배 지역과 환경은 맛과 향, 신선도를 이해하는 중요한 출발점이 됩니다." };
    return { title: sourceTitle || "원료를 보면 제품의 기준이 보입니다", body: "사용된 원료와 출처 정보를 차근차근 살펴보면 제품의 특징을 더 쉽게 이해할 수 있습니다." };
  }

  if (intent === "formula") {
    if (isFresh) return {
      title: "품종마다 맛과 식감은 달라집니다",
      body: "품종의 특징과 당도, 과육의 식감을 함께 살펴보면 내가 원하는 맛의 기준을 더 쉽게 찾을 수 있습니다.",
    };
    if (isBerberine) return {
      title: "배합 구성이 제품의 방향을 보여줍니다",
      body: "주원료와 함께 담은 원료를 살펴보면 어떤 기준으로 구성했는지, 제품이 지향하는 방향을 더 쉽게 이해할 수 있습니다.",
    };
    return {
      title: "함께 담은 원료에도 구성의 이유가 있습니다",
      body: "주원료와 함께 배합된 원료를 한눈에 살펴보고, 제품이 어떤 방향으로 구성되었는지 확인해 보세요.",
    };
  }

  if (intent === "quality") {
    if (isFresh) return {
      title: "수확부터 선별까지, 신선함을 고르는 과정",
      body: "수확 시기와 크기, 색, 상태를 살피는 선별 기준은 균일한 맛과 신선도를 만드는 중요한 과정입니다.",
    };
    return {
      title: "매일 접하는 제품일수록 품질 기준은 분명하게",
      body: profile.certs
        ? `${profile.certs} 등 제품에 표시된 제조·검사·인증 정보를 통해 품질 관리 기준을 살펴볼 수 있습니다.`
        : "제조 정보와 검사 기준, 인증 여부를 함께 살펴보면 제품을 선택할 때의 불안을 줄일 수 있습니다.",
    };
  }

  if (intent === "shipping") return {
    title: "신선함을 지키는 포장과 배송",
    body: "완충 포장과 배송 과정에서 제품의 상태와 신선도를 어떻게 지키는지 살펴보면 받아보는 순간의 품질까지 가늠할 수 있습니다.",
  };

  if (intent === "usage") return {
    title: isFresh ? "신선함을 오래 지키는 보관 방법" : "일상에 맞춰 꾸준히 챙기는 방법",
    body: profile.daily || (isFresh
      ? "제품 특성에 맞는 보관 온도와 방법을 지키면 맛과 신선함을 더 오래 유지할 수 있습니다."
      : "제품 표시사항의 1일 섭취량과 섭취 방법을 확인해 나의 일상 루틴에 맞게 챙겨보세요."),
  };

  if (intent === "comparison") return isFresh
    ? { title: "같아 보여도 맛의 기준은 다릅니다", body: "산지와 품종, 수확 시기, 선별과 보관 기준을 비교하면 원하는 맛과 신선도에 맞는 과일을 고르기 쉬워집니다." }
    : { title: "비슷해 보여도 선택 기준은 다릅니다", body: "원료와 함량, 품질, 사용 기준을 하나씩 비교하면 나에게 맞는 제품을 더 분명하게 고를 수 있습니다." };

  if (intent === "closing") {
    if (isFresh) return {
      title: `산지부터 보관까지 확인하면 더 좋은 ${name}를 고를 수 있습니다`,
      body: "재배 환경과 품종, 수확·선별, 포장·배송과 보관 기준을 비교해 원하는 맛과 신선도에 맞는 제품을 선택해 보세요.",
    };
    if (isOmega3) return {
      title: "EPA·DHA 함량부터 원료와 품질까지 비교해 보세요",
      body: "기능성 성분 함량과 원료 형태, 품질 관리와 섭취 기준을 함께 살펴보고 나에게 맞는 오메가3를 선택하세요.",
    };
    if (isBerberine) return {
      title: "원료와 배합, 품질 정보를 비교해 선택의 기준을 세워보세요",
      body: "베르베린의 원료 출처와 배합 구성, 제조·품질 정보와 섭취 기준을 함께 살펴보고 나에게 맞는 제품을 선택하세요.",
    };
    if (isRedGinseng) return {
      title: "원산지와 제조 기준을 확인하면 선택은 더 분명해집니다",
      body: "홍삼의 원료와 제조 과정, 품질 정보와 섭취 기준을 차근차근 비교해 보세요.",
    };
    return {
      title: "정보를 확인할수록 선택은 더 분명해집니다",
      body: `${name}의 원료와 구성, 품질, 사용 정보를 비교하고 나에게 맞는 기준으로 선택하세요.`,
    };
  }

  return {
    title: sourceTitle || `꼭 확인할 정보 ${index + 1}`,
    body: String(source?.goal || source?.description || "").replace(/입력된|확인된|표시된 내용만|추측하지 않[^.]*\.?/g, "").trim() || `${name}을 선택할 때 필요한 정보를 이해하기 쉽게 정리했습니다.`,
  };
}
