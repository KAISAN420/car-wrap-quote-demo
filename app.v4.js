/**
 * 曜石車藝 Studio — 精品暗黑車款查價與透明區間初估頁（v4 專家精修版）
 * 修正：動態排除已加購項目、移除雙重括號、支援手機底部列自動收合、質感色卡聯動
 */

const DEMO_CONFIG = Object.assign(
  {
    shopName: "曜石車藝 Studio（示範店名）",
    shopLocation: "台北市／台中市（示範地區）",
    lineId: "@demo-carwrap",
    lineUrl: "https://line.me/R/ti/p/@demo-carwrap",
    priceMultiplier: 1.0,
    currency: "NT$",
    disclaimerShort: "本估價為參考行情區間，實際須以實車評估為準。",
    isDemoMode: true,
    defaultVehicle: "sedan",
    defaultPackage: "front_ppf",
  },
  window.DEMO_CONFIG || {}
);

/* ==================== 台灣熱門廠牌與車款資料庫（自動對應 4 級距） ==================== */
const CAR_CATALOG = {
  Toyota: [
    { model: "Yaris / Yaris Cross", tier: "small" },
    { model: "Corolla Altis", tier: "sedan" },
    { model: "Camry", tier: "sedan" },
    { model: "GR86", tier: "sedan" },
    { model: "Corolla Cross", tier: "suv" },
    { model: "RAV4", tier: "suv" },
    { model: "Alphard", tier: "mpv" },
    { model: "Sienna", tier: "mpv" },
  ],
  Tesla: [
    { model: "Model 3", tier: "sedan" },
    { model: "Model S", tier: "sedan" },
    { model: "Model Y", tier: "suv" },
    { model: "Model X", tier: "mpv" },
  ],
  "Mercedes-Benz": [
    { model: "A-Class / B-Class", tier: "small" },
    { model: "C-Class", tier: "sedan" },
    { model: "E-Class / S-Class", tier: "sedan" },
    { model: "GLA / GLB", tier: "suv" },
    { model: "GLC / GLE", tier: "suv" },
    { model: "G-Class / V-Class", tier: "mpv" },
  ],
  BMW: [
    { model: "1 Series / 2 Series", tier: "small" },
    { model: "3 Series / 4 Series", tier: "sedan" },
    { model: "5 Series / i5", tier: "sedan" },
    { model: "X1 / X3 / iX1", tier: "suv" },
    { model: "X5 / X6 / iX", tier: "suv" },
    { model: "X7", tier: "mpv" },
  ],
  Lexus: [
    { model: "LBX / UX", tier: "small" },
    { model: "IS / ES", tier: "sedan" },
    { model: "NX / RX", tier: "suv" },
    { model: "LM", tier: "mpv" },
  ],
  Porsche: [
    { model: "718 Cayman / Boxster", tier: "sedan" },
    { model: "911", tier: "sedan" },
    { model: "Taycan", tier: "sedan" },
    { model: "Macan", tier: "suv" },
    { model: "Cayenne", tier: "suv" },
  ],
  Audi: [
    { model: "A1 / A3", tier: "small" },
    { model: "A4 / A5 / A6", tier: "sedan" },
    { model: "Q2 / Q3", tier: "suv" },
    { model: "Q5 / Q7 / Q8 e-tron", tier: "suv" },
  ],
  Mazda: [
    { model: "Mazda2 / Mazda3", tier: "small" },
    { model: "CX-30", tier: "suv" },
    { model: "CX-5 / CX-60", tier: "suv" },
    { model: "CX-90", tier: "mpv" },
  ],
  Honda: [
    { model: "Fit", tier: "small" },
    { model: "Civic", tier: "sedan" },
    { model: "HR-V / CR-V", tier: "suv" },
    { model: "Odyssey", tier: "mpv" },
  ],
  Volkswagen: [
    { model: "Polo / Golf", tier: "small" },
    { model: "Arteon / Passat", tier: "sedan" },
    { model: "T-Roc / Tiguan", tier: "suv" },
    { model: "Multivan / ID.Buzz", tier: "mpv" },
  ],
  Volvo: [
    { model: "EX30", tier: "small" },
    { model: "S60 / S90", tier: "sedan" },
    { model: "XC40 / XC60", tier: "suv" },
    { model: "XC90", tier: "mpv" },
  ],
  "Land Rover / Kia / 其他": [
    { model: "Mini Cooper / 掀背小車", tier: "small" },
    { model: "其他房車／雙門跑車", tier: "sedan" },
    { model: "Kia EV6 / Sportage / Defender", tier: "suv" },
    { model: "Kia Carnival / 大型 MPV / 皮卡", tier: "mpv" },
  ],
};

/* ==================== 價格矩陣（4 級距參考行情） ==================== */
const PRICING_SPEC = {
  packageRoundingUnit: 1000,
  customPartRoundingUnit: 500,
  carTypes: {
    small: {
      label: "小型車",
      labelEn: "Compact",
      examples: "Yaris / Golf / Fit",
      multiplier: 0.92,
    },
    sedan: {
      label: "房車／跑車",
      labelEn: "Sedan / Coupe",
      examples: "Altis / Model 3 / 911",
      multiplier: 1.0,
    },
    suv: {
      label: "SUV 休旅",
      labelEn: "SUV",
      examples: "RAV4 / Model Y / GLC",
      multiplier: 1.18,
    },
    mpv: {
      label: "大型 MPV",
      labelEn: "Large MPV",
      examples: "Alphard / LM / V-Class",
      multiplier: 1.32,
    },
  },
  parts: {
    front_bumper: { label: "前保桿" },
    hood: { label: "引擎蓋" },
    mirrors: { label: "左右後視鏡" },
    roof: { label: "車頂" },
    doors: { label: "車側門板" },
    rear_bumper: { label: "後保桿／尾門" },
  },
  partOrder: ["front_bumper", "hood", "mirrors", "roof", "doors", "rear_bumper"],
  tiers: {
    entry: { label: "經濟入門", subtitle: "基礎防護／入門預算", badge: "" },
    mainstream: { label: "主流高 CP", subtitle: "最多車主選擇", badge: "推薦" },
    premium: { label: "頂級長保固", subtitle: "一線進口膜料／旗艦層次", badge: "旗艦" },
  },
  wrapColors: [
    { id: "obsidian", name: "曜石黑", hex: "#1c2028" },
    { id: "nardo", name: "納多灰", hex: "#646c76" },
    { id: "glacier", name: "冰川白", hex: "#dce1e7" },
    { id: "midnight_blue", name: "午夜寶藍", hex: "#1e3c68" },
    { id: "racing_green", name: "賽車墨綠", hex: "#1e453b" },
    { id: "burgundy", name: "勃根地酒紅", hex: "#6b212d" },
  ],
  wrapFinishes: {
    gloss: { label: "亮面 Gloss", short: "亮面", surcharge: [0, 0] },
    matte: { label: "消光 Matte", short: "消光", surcharge: [0, 0] },
    satin: { label: "金屬緞面 Satin", short: "緞面", surcharge: [2000, 4000] },
  },
  packages: {
    front_ppf: {
      label: "迎風面透明 PPF",
      tag: "熱銷入門",
      desc: "前保桿＋引擎蓋＋左右後視鏡",
      visualMode: "ppf",
      defaultParts: ["front_bumper", "hood", "mirrors"],
      basePriceByTier: {
        entry: [16000, 20000],
        mainstream: [22000, 28000],
        premium: [30000, 38000],
      },
      daysByTier: {
        entry: "1–1.5 天",
        mainstream: "1.5–2 天",
        premium: "2 天",
      },
      warrantyByTier: {
        entry: "1 年・非人為起邊／脫膠",
        mainstream: "3 年・抗黃變／自修復",
        premium: "5–7 年・原廠電子保固基準",
      },
      included: [
        "前保桿、引擎蓋、左右後視鏡外殼基礎洗車脫脂",
        "電腦裁膜／人工精裁貼合與收邊加熱定型",
        "完工後燈光驗收確認邊緣服貼度",
      ],
      excluded: [
        { text: "前葉子板與 A 柱（需另加選）" },
        { text: "大燈薰黑或修復" },
        { text: "舊膜拆除與殘膠清理", coveredBy: "old_film_removal" },
        { text: "重度拋光與太陽紋深層修復", coveredBy: "heavy_polish" },
        { text: "凹痕修復與烤漆補色、後視鏡底座內側／門邊內側" },
      ],
    },
    full_ppf: {
      label: "全車透明 PPF",
      tag: "全面護盾",
      desc: "全車 6 大外鈑件隱形犀牛皮",
      visualMode: "ppf",
      defaultParts: ["front_bumper", "hood", "mirrors", "roof", "doors", "rear_bumper"],
      basePriceByTier: {
        entry: [55000, 68000],
        mainstream: [78000, 95000],
        premium: [110000, 140000],
      },
      daysByTier: {
        entry: "3–4 天",
        mainstream: "4–5 天",
        premium: "5–7 天",
      },
      warrantyByTier: {
        entry: "2 年・非人為起邊／脫膠",
        mainstream: "5 年・抗黃變／自修復",
        premium: "7–10 年・原廠電子保固基準",
      },
      included: [
        "全車 6 大外鈑件洗車跑土鐵粉去除與基礎漆面整理",
        "透明犀牛皮貼合與必要局部拆裝工資（事前告知）",
        "7 天內免費回廠複檢微調氣泡邊角",
      ],
      excluded: [
        { text: "內裝鋼琴烤漆與螢幕膜" },
        { text: "輪框與卡鉗、擋風玻璃防爆膜" },
        { text: "舊膜拆除與殘膠清理", coveredBy: "old_film_removal" },
        { text: "重度拋光與太陽紋深層修復", coveredBy: "heavy_polish" },
        { text: "已有掉漆／生鏽／凹痕修復（建議先處理再貼膜）" },
      ],
    },
    full_wrap: {
      label: "全車改色膜",
      tag: "風格煥新",
      desc: "6 款展間色卡 × 3 種膜面質感",
      visualMode: "wrap",
      defaultParts: ["front_bumper", "hood", "mirrors", "roof", "doors", "rear_bumper"],
      basePriceByTier: {
        entry: [32000, 39000],
        mainstream: [42000, 52000],
        premium: [58000, 72000],
      },
      daysByTier: {
        entry: "2.5–3 天",
        mainstream: "3–4 天",
        premium: "4–5 天",
      },
      warrantyByTier: {
        entry: "1 年・非人為翹邊／脫膠",
        mainstream: "2–3 年・抗明顯褪色／龜裂",
        premium: "3–5 年・歐美鑄造膜基準",
      },
      included: [
        "全車外鈑件（6 大區域）深層清潔脫脂",
        "指定色系／質感改色膜貼合與必要收邊保護",
        "7 天內免費回廠複檢收邊",
      ],
      excluded: [
        { text: "門邊內側與引擎室（預設只貼外鈑件，若需包門邊須另估）" },
        { text: "監理站變更行照顏色規費與代辦（細節需人工確認）" },
        { text: "舊膜拆除與殘膠清理", coveredBy: "old_film_removal" },
        { text: "重度拋光與太陽紋深層修復", coveredBy: "heavy_polish" },
        { text: "電鍍／特殊變色龍等客製色系加價" },
      ],
    },
    full_coating: {
      label: "全車鍍膜",
      tag: "疏水護漆",
      desc: "陶瓷／石墨烯鏡面護漆方案",
      visualMode: "coating",
      defaultParts: ["front_bumper", "hood", "mirrors", "roof", "doors", "rear_bumper"],
      basePriceByTier: {
        entry: [8000, 11000],
        mainstream: [14000, 19000],
        premium: [22000, 30000],
      },
      daysByTier: {
        entry: "1 天",
        mainstream: "1.5–2 天",
        premium: "2–3 天",
      },
      warrantyByTier: {
        entry: "6–12 個月・視洗車保養頻率",
        mainstream: "18–24 個月・需定期回廠維護",
        premium: "36 個月・需定期回廠維護",
      },
      included: [
        "全車高壓預洗、中性泡沫精洗、鐵粉／柏油／磁土深層清潔",
        "脫脂前處理與指定層數陶瓷／石墨烯鍍膜施工",
        "紅外線烘烤固化（依店家設備）",
      ],
      excluded: [
        { text: "重度拋光與深層刮傷修正（預設僅含基礎清潔或輕度提亮）", coveredBy: "heavy_polish" },
        { text: "前擋玻璃深層除油膜與玻璃鍍膜", coveredBy: "front_glass_coat" },
        { text: "內裝環保材質防護與皮革護理", coveredBy: "interior_coat" },
        { text: "跳石防護（鍍膜不具抗石擊功能，抗跳石請改選 PPF）" },
      ],
    },
    custom_parts: {
      label: "局部自選部位",
      tag: "自由搭配",
      desc: "勾選需要的單獨部位彈性試算",
      visualMode: "ppf_or_wrap",
      defaultParts: ["front_bumper", "hood"],
      tierMultiplier: {
        entry: 0.78,
        mainstream: 1.0,
        premium: 1.3,
      },
      partBaseByMaterial: {
        ppf: {
          front_bumper: [9000, 12000],
          hood: [9000, 12000],
          mirrors: [3000, 4500],
          roof: [9000, 13000],
          doors: [20000, 26000],
          rear_bumper: [11000, 15000],
        },
        wrap: {
          front_bumper: [6000, 8000],
          hood: [5000, 7000],
          mirrors: [2000, 3000],
          roof: [5500, 8000],
          doors: [12000, 16000],
          rear_bumper: [7000, 9500],
        },
      },
      included: [
        "僅針對已勾選之部位進行清潔脫脂、裁膜貼合與收邊檢查",
        "完工後現場燈光驗收",
      ],
      excluded: [
        { text: "未勾選部位之清潔拋光與貼膜" },
        { text: "舊膜拆除與殘膠清理", coveredBy: "old_film_removal" },
        { text: "重度拋光與太陽紋深層修復", coveredBy: "heavy_polish" },
        { text: "跨部位色差擔保（局部補改色膜可能有些微批次色差，須實車比對）" },
      ],
    },
  },
  addOns: {
    front_glass_coat: {
      label: "前擋玻璃鍍膜（含除油膜）",
      desc: "清除油膜水垢並施作長效潑水塗層，提升雨天視線",
      extraDays: "可併工施作",
      priceByCarType: {
        small: [1800, 2200],
        sedan: [1800, 2500],
        suv: [2000, 2600],
        mpv: [2200, 2800],
      },
    },
    interior_coat: {
      label: "內裝環保材質防護塗料",
      desc: "延緩日曬氧化與塑件出油，方便日常清潔",
      extraDays: "可併工施作",
      priceByCarType: {
        small: [5000, 6000],
        sedan: [5500, 6500],
        suv: [6500, 7500],
        mpv: [7000, 8500],
      },
    },
    old_film_removal: {
      label: "舊膜拆除／殘膠清潔",
      desc: "若舊膜已嚴重粉化、龜裂或屬劣質膠，工時與費用須現場另估",
      extraDays: "＋1–2 天",
      priceByCarType: {
        small: [7000, 13000],
        sedan: [8000, 15000],
        suv: [10000, 18000],
        mpv: [11000, 20000],
      },
    },
    heavy_polish: {
      label: "重度拋光（太陽紋／水斑修復）",
      desc: "含多階段鏡面修正；已見底漆之深層刮傷無法完全消除",
      extraDays: "＋0.5–1 天",
      priceByCarType: {
        small: [5500, 9000],
        sedan: [6000, 10000],
        suv: [7500, 12000],
        mpv: [8500, 13500],
      },
    },
  },
};

/* ==================== 工具函式 ==================== */
const roundTo = (val, unit) => Math.round(val / unit) * unit;
const formatNT = (num) => `${DEMO_CONFIG.currency}${Number(num || 0).toLocaleString("zh-TW")}`;

function resolveVisualMode(state) {
  const pkg = PRICING_SPEC.packages[state.packageId];
  if (!pkg) return "ppf";
  if (pkg.visualMode === "ppf_or_wrap") {
    return state.customMaterial === "wrap" ? "wrap" : "ppf";
  }
  return pkg.visualMode;
}

/* ==================== 確定性估價引擎 ==================== */
export function calculateQuote(state) {
  const carType = PRICING_SPEC.carTypes[state.vehicle] || PRICING_SPEC.carTypes.sedan;
  const pkg = PRICING_SPEC.packages[state.packageId] || PRICING_SPEC.packages.front_ppf;
  const tierKey = PRICING_SPEC.tiers[state.tier] ? state.tier : "mainstream";
  const visualMode = resolveVisualMode(state);
  const mult = Number(DEMO_CONFIG.priceMultiplier) || 1.0;

  let min = 0;
  let max = 0;
  let daysText = "—";
  let warrantyText = "";

  const selectedPartIds = PRICING_SPEC.partOrder.filter((id) => state.selectedParts.has(id));

  if (state.packageId === "custom_parts") {
    const unit = PRICING_SPEC.customPartRoundingUnit;
    const matKey = visualMode === "wrap" ? "wrap" : "ppf";
    const partTable = pkg.partBaseByMaterial[matKey];
    const tMult = pkg.tierMultiplier[tierKey] || 1.0;

    if (selectedPartIds.length > 0) {
      let baseMin = 0;
      let baseMax = 0;
      for (const pid of selectedPartIds) {
        const range = partTable[pid] || [0, 0];
        baseMin += range[0];
        baseMax += range[1];
      }
      min = roundTo(baseMin * tMult * carType.multiplier * mult, unit);
      max = roundTo(baseMax * tMult * carType.multiplier * mult, unit);
    }

    if (selectedPartIds.length === 0) daysText = "請先選取至少 1 個部位";
    else if (selectedPartIds.length <= 2) daysText = "約 1 天";
    else if (selectedPartIds.length <= 4) daysText = "約 1.5–2.5 天";
    else daysText = "約 3–4 天（建議參考全車方案）";

    const refPkg = matKey === "wrap" ? PRICING_SPEC.packages.full_wrap : PRICING_SPEC.packages.full_ppf;
    warrantyText = refPkg.warrantyByTier[tierKey];
  } else {
    const unit = PRICING_SPEC.packageRoundingUnit;
    const base = pkg.basePriceByTier[tierKey];
    min = roundTo(base[0] * carType.multiplier * mult, unit);
    max = roundTo(base[1] * carType.multiplier * mult, unit);
    daysText = pkg.daysByTier[tierKey];
    warrantyText = pkg.warrantyByTier[tierKey];
  }

  if (visualMode === "wrap" && selectedPartIds.length > 0) {
    const finishObj = PRICING_SPEC.wrapFinishes[state.wrapFinish] || PRICING_SPEC.wrapFinishes.gloss;
    min += finishObj.surcharge[0];
    max += finishObj.surcharge[1];
  }

  const extraDaysList = [];
  const activeAddOns = [];
  for (const [key, addon] of Object.entries(PRICING_SPEC.addOns)) {
    if (state.addOns.has(key)) {
      const range = addon.priceByCarType[state.vehicle] || addon.priceByCarType.sedan;
      min += roundTo(range[0] * mult, 100);
      max += roundTo(range[1] * mult, 100);
      if (addon.extraDays && !addon.extraDays.includes("併工")) {
        extraDaysList.push(addon.extraDays);
      }
      activeAddOns.push(addon.label);
    }
  }

  min = Number.isFinite(min) && min >= 0 ? min : 0;
  max = Number.isFinite(max) && max >= min ? max : min;

  const fullDaysText = extraDaysList.length
    ? `${daysText}（含前置 ${extraDaysList.join("、")}）`
    : daysText;

  // 動態計算「包含／不包含」清單：已勾選的加購自動升為包含、從不包含中移除，杜絕自相矛盾
  const includedList = [...pkg.included];
  for (const label of activeAddOns) {
    includedList.push(`已加購：${label}`);
  }
  const excludedList = pkg.excluded
    .filter((entry) => !entry.coveredBy || !state.addOns.has(entry.coveredBy))
    .map((entry) => entry.text);

  return {
    min,
    max,
    hasSelection: selectedPartIds.length > 0,
    selectedPartIds,
    daysText: fullDaysText,
    warrantyText,
    visualMode,
    activeAddOns,
    included: includedList,
    excluded: excludedList,
    suggestFullPackage: state.packageId === "custom_parts" && selectedPartIds.length >= 6,
  };
}

/* ==================== 狀態管理與 URL Hash 分享 ==================== */
const defaultPkgKey = PRICING_SPEC.packages[DEMO_CONFIG.defaultPackage]
  ? DEMO_CONFIG.defaultPackage
  : "front_ppf";

const state = {
  brand: "",
  model: "",
  vehicle: PRICING_SPEC.carTypes[DEMO_CONFIG.defaultVehicle]
    ? DEMO_CONFIG.defaultVehicle
    : "sedan",
  packageId: defaultPkgKey,
  customMaterial: "ppf",
  selectedParts: new Set(PRICING_SPEC.packages[defaultPkgKey].defaultParts),
  tier: "mainstream",
  wrapColorId: "midnight_blue",
  wrapFinish: "gloss",
  addOns: new Set(),
  privacyAccepted: false,
};

function restoreStateFromHash() {
  const hash = window.location.hash || "";
  if (!hash.startsWith("#quote=")) return;
  try {
    const params = new URLSearchParams(hash.slice(7));
    const b = params.get("b") || "";
    const m = params.get("m") || "";
    const v = params.get("v");
    const pkg = params.get("pkg");
    const tier = params.get("tier");
    const mat = params.get("mat");
    const color = params.get("color");
    const finish = params.get("finish");
    const parts = params.get("parts");
    const addons = params.get("addons");

    if (b && CAR_CATALOG[b]) {
      state.brand = b;
      const found = CAR_CATALOG[b].find((item) => item.model === m);
      if (found) {
        state.model = found.model;
        state.vehicle = found.tier;
      }
    }
    if (v && PRICING_SPEC.carTypes[v]) state.vehicle = v;
    if (pkg && PRICING_SPEC.packages[pkg]) {
      state.packageId = pkg;
      state.selectedParts = new Set(PRICING_SPEC.packages[pkg].defaultParts);
    }
    if (tier && PRICING_SPEC.tiers[tier]) state.tier = tier;
    if (mat === "ppf" || mat === "wrap") state.customMaterial = mat;
    if (color && PRICING_SPEC.wrapColors.some((c) => c.id === color)) state.wrapColorId = color;
    if (finish && PRICING_SPEC.wrapFinishes[finish]) state.wrapFinish = finish;
    if (parts !== null && parts.length > 0) {
      const validParts = parts.split(",").filter((p) => PRICING_SPEC.parts[p]);
      if (validParts.length) state.selectedParts = new Set(validParts);
    }
    if (addons) {
      addons.split(",").forEach((a) => {
        if (PRICING_SPEC.addOns[a]) state.addOns.add(a);
      });
    }
  } catch {
    // 忽略異常 hash
  }
}

function buildShareUrl() {
  const params = new URLSearchParams();
  if (state.brand) params.set("b", state.brand);
  if (state.model) params.set("m", state.model);
  params.set("v", state.vehicle);
  params.set("pkg", state.packageId);
  params.set("tier", state.tier);
  if (state.packageId === "custom_parts") params.set("mat", state.customMaterial);
  if (resolveVisualMode(state) === "wrap") {
    params.set("color", state.wrapColorId);
    params.set("finish", state.wrapFinish);
  }
  params.set("parts", PRICING_SPEC.partOrder.filter((id) => state.selectedParts.has(id)).join(","));
  if (state.addOns.size > 0) params.set("addons", [...state.addOns].join(","));
  return `${window.location.origin}${window.location.pathname}#quote=${params.toString()}`;
}

function syncUrlHash() {
  const nextHash = `#quote=${buildShareUrl().split("#quote=")[1]}`;
  if (window.location.hash !== nextHash) {
    history.replaceState(null, "", nextHash);
  }
}

let toastTimer = null;

/* ==================== DOM 參照 ==================== */
const els = {
  shopName: document.getElementById("shop-name"),
  shopTagline: document.getElementById("shop-tagline"),
  demoBadge: document.getElementById("demo-badge"),
  footerShopInfo: document.getElementById("footer-shop-info"),
  mobileStickyBar: document.getElementById("mobile-sticky-bar"),
  mobilePeekPrice: document.getElementById("mobile-peek-price"),
  stepQuote: document.getElementById("step-quote"),
  brandCombobox: document.getElementById("brand-combobox"),
  brandInput: document.getElementById("brand-input"),
  brandClear: document.getElementById("brand-clear"),
  brandToggle: document.getElementById("brand-toggle"),
  brandListbox: document.getElementById("brand-listbox"),
  modelCombobox: document.getElementById("model-combobox"),
  modelInput: document.getElementById("model-input"),
  modelClear: document.getElementById("model-clear"),
  modelToggle: document.getElementById("model-toggle"),
  modelListbox: document.getElementById("model-listbox"),
  btnShareTop: document.getElementById("btn-share-top"),
  mappedStatusText: document.getElementById("mapped-status-text"),
  vehicleOptions: document.getElementById("vehicle-options"),
  packageOptions: document.getElementById("package-options"),
  customServiceBlock: document.getElementById("custom-service-block"),
  serviceTypeOptions: document.getElementById("service-type-options"),
  wrapStyleBlock: document.getElementById("wrap-style-block"),
  selectedColorName: document.getElementById("selected-color-name"),
  wrapColorOptions: document.getElementById("wrap-color-options"),
  wrapFinishOptions: document.getElementById("wrap-finish-options"),
  selectedPartsCount: document.getElementById("selected-parts-count"),
  partToggleGrid: document.getElementById("part-toggle-grid"),
  fullPkgTip: document.getElementById("full-pkg-tip"),
  gradeOptions: document.getElementById("grade-options"),
  addonOptions: document.getElementById("addon-options"),
  quotePackageLabel: document.getElementById("quote-package-label"),
  quoteWarrantyPill: document.getElementById("quote-warranty-pill"),
  quotePriceRange: document.getElementById("quote-price-range"),
  quoteDays: document.getElementById("quote-days"),
  quotePartsTag: document.getElementById("quote-parts-tag"),
  summaryVehicle: document.getElementById("summary-vehicle"),
  summaryAppearance: document.getElementById("summary-appearance"),
  summaryParts: document.getElementById("summary-parts"),
  summaryAddons: document.getElementById("summary-addons"),
  quoteIncludedList: document.getElementById("quote-included-list"),
  quoteExcludedList: document.getElementById("quote-excluded-list"),
  lineSummaryPreview: document.getElementById("line-summary-preview"),
  privacyConsent: document.getElementById("privacy-consent"),
  privacyLabel: document.getElementById("privacy-label"),
  privacyError: document.getElementById("privacy-error"),
  btnLineCta: document.getElementById("btn-line-cta"),
  btnCopyLink: document.getElementById("btn-copy-link"),
  btnCopyOnly: document.getElementById("btn-copy-only"),
  toast: document.getElementById("toast"),
};

/* ==================== 品牌初始化 ==================== */
function hydrateBranding() {
  if (els.shopName) els.shopName.textContent = DEMO_CONFIG.shopName;
  if (els.shopTagline) {
    els.shopTagline.textContent = `${DEMO_CONFIG.shopLocation}・透明犀牛皮 PPF / 改色膜 / 陶瓷鍍膜`;
  }
  if (els.demoBadge) els.demoBadge.hidden = !DEMO_CONFIG.isDemoMode;
  if (els.footerShopInfo) els.footerShopInfo.textContent = `${DEMO_CONFIG.shopName} · 透明區間線上初估頁`;
  document.title = `${DEMO_CONFIG.shopName}｜透明區間線上初估價`;
}

/* ==================== 自訂深色可搜尋 Combobox ==================== */
function getAllModelsList() {
  const list = [];
  for (const [brand, items] of Object.entries(CAR_CATALOG)) {
    for (const item of items) {
      list.push({ brand, model: item.model, tier: item.tier });
    }
  }
  return list;
}

function openCombobox(which) {
  const isBrand = which === "brand";
  const box = isBrand ? els.brandCombobox : els.modelCombobox;
  const list = isBrand ? els.brandListbox : els.modelListbox;
  const input = isBrand ? els.brandInput : els.modelInput;
  const otherBox = isBrand ? els.modelCombobox : els.brandCombobox;
  const otherList = isBrand ? els.modelListbox : els.brandListbox;
  const otherInput = isBrand ? els.modelInput : els.brandInput;

  otherBox.classList.remove("is-open");
  otherList.hidden = true;
  otherInput.setAttribute("aria-expanded", "false");

  box.classList.add("is-open");
  list.hidden = false;
  input.setAttribute("aria-expanded", "true");
}

function closeCombobox(which) {
  const isBrand = which === "brand";
  const box = isBrand ? els.brandCombobox : els.modelCombobox;
  const list = isBrand ? els.brandListbox : els.modelListbox;
  const input = isBrand ? els.brandInput : els.modelInput;

  box.classList.remove("is-open");
  list.hidden = true;
  input.setAttribute("aria-expanded", "false");
}

function renderBrandList(query = "") {
  const q = query.trim().toLowerCase();
  const brands = Object.keys(CAR_CATALOG).filter((b) => !q || b.toLowerCase().includes(q));
  if (brands.length === 0) {
    els.brandListbox.innerHTML = `<li class="combobox-empty">找不到符合「${query}」的廠牌</li>`;
    return;
  }
  els.brandListbox.innerHTML = brands
    .map(
      (b) => `
      <li class="combobox-option ${state.brand === b ? "is-selected" : ""}" role="option" data-pick-brand="${b}" aria-selected="${state.brand === b}">
        <span class="opt-label">${b}</span>
        <span class="opt-meta">${CAR_CATALOG[b].length} 款</span>
      </li>`
    )
    .join("");
}

function renderModelList(query = "") {
  const q = query.trim().toLowerCase();
  const source =
    state.brand && CAR_CATALOG[state.brand]
      ? CAR_CATALOG[state.brand].map((item) => ({ brand: state.brand, model: item.model, tier: item.tier }))
      : getAllModelsList();

  const filtered = source.filter(
    (item) =>
      !q ||
      item.model.toLowerCase().includes(q) ||
      item.brand.toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    els.modelListbox.innerHTML = `<li class="combobox-empty">找不到符合的車款，可改點下方 4 級距</li>`;
    return;
  }

  els.modelListbox.innerHTML = filtered
    .map((item) => {
      const tierLabel = PRICING_SPEC.carTypes[item.tier].label;
      const isSelected = state.brand === item.brand && state.model === item.model;
      const displayLabel = state.brand ? item.model : `${item.brand} ${item.model}`;
      return `
      <li class="combobox-option ${isSelected ? "is-selected" : ""}" role="option"
        data-pick-brand="${item.brand}" data-pick-model="${item.model}" data-pick-tier="${item.tier}"
        aria-selected="${isSelected}">
        <span class="opt-label">${displayLabel}</span>
        <span class="opt-meta">${tierLabel}</span>
      </li>`;
    })
    .join("");
}

function syncComboboxInputs() {
  if (document.activeElement !== els.brandInput) {
    els.brandInput.value = state.brand;
  }
  if (document.activeElement !== els.modelInput) {
    els.modelInput.value = state.model;
  }
  els.brandClear.hidden = !state.brand && !els.brandInput.value;
  els.modelClear.hidden = !state.model && !els.modelInput.value;
}

/* ==================== 渲染控制項 ==================== */
function renderVehicleOptions() {
  els.vehicleOptions.innerHTML = Object.entries(PRICING_SPEC.carTypes)
    .map(([key, info]) => {
      const multLabel = info.multiplier === 1 ? "基準 ×1.00" : `係數 ×${info.multiplier.toFixed(2)}`;
      return `
      <button type="button" class="vehicle-btn ${state.vehicle === key ? "is-selected" : ""}" data-vehicle="${key}" role="radio" aria-checked="${state.vehicle === key}">
        <span class="vehicle-code">${info.labelEn}</span>
        <span class="vehicle-name">${info.label}</span>
        <span class="vehicle-examples">${info.examples}</span>
        <span class="vehicle-mult">${multLabel}</span>
      </button>`;
    })
    .join("");
}

function renderPackageOptions() {
  els.packageOptions.innerHTML = Object.entries(PRICING_SPEC.packages)
    .map(([key, pkg]) => `
      <button type="button" class="pkg-btn ${state.packageId === key ? "is-selected" : ""}" data-package="${key}" role="radio" aria-checked="${state.packageId === key}">
        <div class="pkg-top">
          <span class="pkg-name">${pkg.label}</span>
          <span class="pkg-tag">${pkg.tag}</span>
        </div>
        <span class="pkg-desc">${pkg.desc}</span>
      </button>`)
    .join("");
}

function renderServiceTypeOptions() {
  const options = [
    { key: "ppf", label: "透明犀牛皮 PPF" },
    { key: "wrap", label: "改色膜 Wrap" },
  ];
  els.serviceTypeOptions.innerHTML = options
    .map(
      (opt) => `
      <button type="button" class="seg-btn ${state.customMaterial === opt.key ? "is-selected" : ""}" data-custom-mat="${opt.key}" role="radio" aria-checked="${state.customMaterial === opt.key}">
        ${opt.label}
      </button>`
    )
    .join("");
}

function renderWrapStyleOptions() {
  const currentColor =
    PRICING_SPEC.wrapColors.find((c) => c.id === state.wrapColorId) || PRICING_SPEC.wrapColors[0];
  const finObj = PRICING_SPEC.wrapFinishes[state.wrapFinish] || PRICING_SPEC.wrapFinishes.gloss;
  els.selectedColorName.textContent = `${currentColor.name}・${finObj.short}`;

  els.wrapColorOptions.innerHTML = PRICING_SPEC.wrapColors
    .map(
      (c) => `
      <button type="button" class="swatch-card ${state.wrapColorId === c.id ? "is-selected" : ""}"
        data-color="${c.id}" role="radio" aria-checked="${state.wrapColorId === c.id}">
        <span class="swatch-chip" data-finish="${state.wrapFinish}" style="--swatch-color:${c.hex}" aria-hidden="true"></span>
        <span>${c.name}</span>
      </button>`
    )
    .join("");

  els.wrapFinishOptions.innerHTML = Object.entries(PRICING_SPEC.wrapFinishes)
    .map(([key, fin]) => {
      const extra = fin.surcharge[0] > 0 ? ` (+${fin.surcharge[0] / 1000}–${fin.surcharge[1] / 1000}k)` : "";
      return `
      <button type="button" class="seg-btn ${state.wrapFinish === key ? "is-selected" : ""}" data-finish="${key}" role="radio" aria-checked="${state.wrapFinish === key}">
        ${fin.short}${extra}
      </button>`;
    })
    .join("");
}

function renderPartToggleGrid() {
  els.selectedPartsCount.textContent = `${state.selectedParts.size} / 6 部位`;
  els.partToggleGrid.innerHTML = PRICING_SPEC.partOrder
    .map((pid) => {
      const active = state.selectedParts.has(pid);
      return `
      <button type="button" class="part-chip ${active ? "is-selected" : ""}" data-part="${pid}" aria-pressed="${active}">
        <span class="part-dot" aria-hidden="true"></span>
        <span>${PRICING_SPEC.parts[pid].label}</span>
      </button>`;
    })
    .join("");
}

function renderGradeOptions() {
  const pkg = PRICING_SPEC.packages[state.packageId];
  els.gradeOptions.innerHTML = Object.entries(PRICING_SPEC.tiers)
    .map(([key, tier]) => {
      const active = state.tier === key;
      const rightText =
        state.packageId === "custom_parts"
          ? `${Math.round(pkg.tierMultiplier[key] * 100)}% 基準`
          : `保固 ${pkg.warrantyByTier[key].split("・")[0]}`;
      return `
      <button type="button" class="grade-card ${active ? "is-selected" : ""}" data-tier="${key}" role="radio" aria-checked="${active}">
        <div>
          <div class="grade-title-row">
            <span class="grade-name">${tier.label}</span>
            ${tier.badge ? `<span class="grade-badge">${tier.badge}</span>` : ""}
          </div>
          <span class="grade-desc">${tier.subtitle}</span>
        </div>
        <span class="grade-warranty">${rightText}</span>
      </button>`;
    })
    .join("");
}

/* 加購項目：首次建立 DOM，之後僅原位更新價格與勾選狀態（避免重建造成元素閃跳） */
let addOnsMounted = false;
function mountOrUpdateAddOns() {
  const mult = Number(DEMO_CONFIG.priceMultiplier) || 1.0;

  if (!addOnsMounted) {
    els.addonOptions.innerHTML = Object.entries(PRICING_SPEC.addOns)
      .map(
        ([key, addon]) => `
        <label class="addon-row" data-addon-row="${key}">
          <input type="checkbox" data-addon="${key}" />
          <span class="custom-checkbox" aria-hidden="true"></span>
          <span class="addon-text">
            <span class="addon-name">${addon.label}</span>
            <span class="addon-desc">${addon.desc}（${addon.extraDays}）</span>
          </span>
          <span class="addon-price" data-addon-price="${key}"></span>
        </label>`
      )
      .join("");
    addOnsMounted = true;
  }

  for (const [key, addon] of Object.entries(PRICING_SPEC.addOns)) {
    const row = els.addonOptions.querySelector(`[data-addon-row="${key}"]`);
    const input = els.addonOptions.querySelector(`input[data-addon="${key}"]`);
    const priceEl = els.addonOptions.querySelector(`[data-addon-price="${key}"]`);
    const checked = state.addOns.has(key);
    const raw = addon.priceByCarType[state.vehicle] || addon.priceByCarType.sedan;
    const pMin = roundTo(raw[0] * mult, 100);
    const pMax = roundTo(raw[1] * mult, 100);

    if (row) row.classList.toggle("is-checked", checked);
    if (input) input.checked = checked;
    if (priceEl) priceEl.textContent = `+${formatNT(pMin)}–${pMax.toLocaleString("zh-TW")}`;
  }
}

/* ==================== 摘要文字（消除巢狀雙重括號） ==================== */
function getCarDisplayLabel() {
  const carType = PRICING_SPEC.carTypes[state.vehicle];
  if (state.brand && state.model) {
    return `${state.brand} ${state.model}（${carType.label}）`;
  }
  return `${carType.label}（${carType.labelEn}）`;
}

function buildAppearanceText(visualMode) {
  const colorObj = PRICING_SPEC.wrapColors.find((c) => c.id === state.wrapColorId);
  const finObj = PRICING_SPEC.wrapFinishes[state.wrapFinish];
  if (visualMode === "wrap") return `${colorObj.name}｜${finObj.label}`;
  if (visualMode === "coating") return "陶瓷／石墨烯鏡面鍍膜";
  return "透明犀牛皮（保留原漆）";
}

function buildLineSummary(quote) {
  const pkg = PRICING_SPEC.packages[state.packageId];
  const tier = PRICING_SPEC.tiers[state.tier];
  const partsText = quote.selectedPartIds.length
    ? quote.selectedPartIds.map((pid) => PRICING_SPEC.parts[pid].label).join("、")
    : "尚未選取";
  const addOnsText = quote.activeAddOns.length ? quote.activeAddOns.join("、") : "無";
  const rangeText = quote.hasSelection
    ? `${formatNT(quote.min)} – ${formatNT(quote.max)}（參考行情區間，實際須以實車評估為準）`
    : "尚未選取施作部位";

  return [
    `【${DEMO_CONFIG.shopName}｜線上初估需求單】`,
    "────────────────────",
    `愛車資訊：${getCarDisplayLabel()}`,
    `施作項目：${pkg.label}`,
    `選取部位：${partsText}`,
    `等級方案：${tier.label}｜${quote.warrantyText}`,
    `外觀設定：${buildAppearanceText(quote.visualMode)}`,
    `加購項目：${addOnsText}`,
    "────────────────────",
    `參考區間：${rangeText}`,
    `預估工期：${quote.daysText}`,
    `試算連結：${buildShareUrl()}`,
    "────────────────────",
    "車主補充（選填）：",
    "・車款年份／車色：",
    "・預計施工日期：",
    "・是否有舊膜／重烤漆／刮傷：",
    "（建議一併傳送車頭、車側 2–3 張實車照片，方便師傅更精準評估）",
  ].join("\n");
}

/* ==================== 同步畫面 ==================== */
function syncUI() {
  const visualMode = resolveVisualMode(state);
  const quote = calculateQuote(state);
  const carType = PRICING_SPEC.carTypes[state.vehicle];
  const pkg = PRICING_SPEC.packages[state.packageId];
  const tier = PRICING_SPEC.tiers[state.tier];

  els.customServiceBlock.hidden = state.packageId !== "custom_parts";
  els.wrapStyleBlock.hidden = visualMode !== "wrap";

  syncComboboxInputs();
  renderVehicleOptions();
  renderPackageOptions();
  renderServiceTypeOptions();
  renderWrapStyleOptions();
  renderPartToggleGrid();
  renderGradeOptions();
  mountOrUpdateAddOns();

  els.mappedStatusText.textContent =
    state.brand && state.model
      ? `已依 ${state.brand} ${state.model} 自動對應：${carType.label}（係數 ×${carType.multiplier.toFixed(2)}）`
      : `目前級距：${carType.label}（係數 ×${carType.multiplier.toFixed(2)}）`;

  if (els.fullPkgTip) els.fullPkgTip.hidden = !quote.suggestFullPackage;

  els.quotePackageLabel.textContent = `${pkg.label}・${tier.label}`;
  els.quoteWarrantyPill.textContent = `保固 ${quote.warrantyText.split("・")[0]}`;

  const priceLabel = quote.hasSelection
    ? `${formatNT(quote.min)} – ${quote.max.toLocaleString("zh-TW")}`
    : "請選取部位";

  els.quotePriceRange.textContent = priceLabel;
  if (els.mobilePeekPrice) els.mobilePeekPrice.textContent = quote.hasSelection ? priceLabel : "NT$—";
  els.quoteDays.textContent = `預估工期：${quote.daysText}`;
  els.quotePartsTag.textContent = `已選 ${quote.selectedPartIds.length} 個部位`;

  els.summaryVehicle.textContent = getCarDisplayLabel();
  els.summaryAppearance.textContent = buildAppearanceText(visualMode);
  els.summaryParts.textContent = quote.selectedPartIds.length
    ? quote.selectedPartIds.map((pid) => PRICING_SPEC.parts[pid].label).join("、")
    : "尚未選取";
  els.summaryAddons.textContent = quote.activeAddOns.length ? quote.activeAddOns.join("、") : "無";

  els.quoteIncludedList.innerHTML = quote.included.map((item) => `<li>${item}</li>`).join("");
  els.quoteExcludedList.innerHTML = quote.excluded.map((item) => `<li>${item}</li>`).join("");
  els.lineSummaryPreview.textContent = buildLineSummary(quote);

  syncUrlHash();
}

/* ==================== 部位切換 ==================== */
function togglePart(partId) {
  if (!PRICING_SPEC.parts[partId]) return;
  if (state.packageId !== "custom_parts") {
    const currentMode = resolveVisualMode(state);
    state.customMaterial = currentMode === "wrap" ? "wrap" : "ppf";
    state.packageId = "custom_parts";
  }
  if (state.selectedParts.has(partId)) state.selectedParts.delete(partId);
  else state.selectedParts.add(partId);
  syncUI();
}

/* ==================== Toast 與剪貼簿 ==================== */
function showToast(msg) {
  if (!els.toast) return;
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 3600);
}

async function copyTextSafe(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback
    }
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

/* ==================== 手機底部浮動列自動收合（滑到 Step 04 時隱藏） ==================== */
function initStickyObserver() {
  if (!("IntersectionObserver" in window) || !els.stepQuote || !els.mobileStickyBar) return;
  const io = new IntersectionObserver(
    (entries) => {
      const visible = entries.some((entry) => entry.isIntersecting);
      els.mobileStickyBar.classList.toggle("is-dismissed", visible);
    },
    { threshold: 0.12 }
  );
  io.observe(els.stepQuote);
}

/* ==================== 事件綁定 ==================== */
function bindEvents() {
  els.brandInput.addEventListener("focus", () => {
    renderBrandList(els.brandInput.value === state.brand ? "" : els.brandInput.value);
    openCombobox("brand");
  });
  els.brandInput.addEventListener("input", () => {
    els.brandClear.hidden = !els.brandInput.value;
    renderBrandList(els.brandInput.value);
    openCombobox("brand");
  });
  els.brandToggle.addEventListener("click", () => {
    if (els.brandListbox.hidden) {
      renderBrandList("");
      openCombobox("brand");
      els.brandInput.focus();
    } else {
      closeCombobox("brand");
    }
  });
  els.brandClear.addEventListener("click", () => {
    state.brand = "";
    state.model = "";
    els.brandInput.value = "";
    els.modelInput.value = "";
    renderBrandList("");
    renderModelList("");
    syncUI();
    els.brandInput.focus();
  });
  els.brandListbox.addEventListener("click", (e) => {
    const opt = e.target.closest("[data-pick-brand]");
    if (!opt) return;
    state.brand = opt.dataset.pickBrand;
    state.model = "";
    els.brandInput.value = state.brand;
    els.modelInput.value = "";
    closeCombobox("brand");
    syncUI();
    renderModelList("");
    openCombobox("model");
    els.modelInput.focus();
  });

  els.modelInput.addEventListener("focus", () => {
    renderModelList(els.modelInput.value === state.model ? "" : els.modelInput.value);
    openCombobox("model");
  });
  els.modelInput.addEventListener("input", () => {
    els.modelClear.hidden = !els.modelInput.value;
    renderModelList(els.modelInput.value);
    openCombobox("model");
  });
  els.modelToggle.addEventListener("click", () => {
    if (els.modelListbox.hidden) {
      renderModelList("");
      openCombobox("model");
      els.modelInput.focus();
    } else {
      closeCombobox("model");
    }
  });
  els.modelClear.addEventListener("click", () => {
    state.model = "";
    els.modelInput.value = "";
    renderModelList("");
    syncUI();
    els.modelInput.focus();
  });
  els.modelListbox.addEventListener("click", (e) => {
    const opt = e.target.closest("[data-pick-model]");
    if (!opt) return;
    state.brand = opt.dataset.pickBrand;
    state.model = opt.dataset.pickModel;
    state.vehicle = opt.dataset.pickTier;
    els.brandInput.value = state.brand;
    els.modelInput.value = state.model;
    closeCombobox("model");
    syncUI();
  });

  document.addEventListener("click", (e) => {
    if (!els.brandCombobox.contains(e.target)) closeCombobox("brand");
    if (!els.modelCombobox.contains(e.target)) closeCombobox("model");
  });

  const handleCopyShareLink = async () => {
    const ok = await copyTextSafe(buildShareUrl());
    showToast(ok ? "已複製試算連結！可直接貼給家人或朋友看這組價格" : "複製失敗，請直接複製瀏覽器網址列");
  };

  els.btnShareTop.addEventListener("click", handleCopyShareLink);
  els.btnCopyLink.addEventListener("click", handleCopyShareLink);

  els.vehicleOptions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-vehicle]");
    if (!btn) return;
    state.vehicle = btn.dataset.vehicle;
    state.brand = "";
    state.model = "";
    syncUI();
  });

  els.packageOptions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-package]");
    if (!btn) return;
    const key = btn.dataset.package;
    state.packageId = key;
    state.selectedParts = new Set(PRICING_SPEC.packages[key].defaultParts);
    syncUI();
  });

  els.serviceTypeOptions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-custom-mat]");
    if (!btn) return;
    state.customMaterial = btn.dataset.customMat;
    syncUI();
  });

  els.wrapColorOptions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-color]");
    if (!btn) return;
    state.wrapColorId = btn.dataset.color;
    syncUI();
  });

  els.wrapFinishOptions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-finish]");
    if (!btn) return;
    state.wrapFinish = btn.dataset.finish;
    syncUI();
  });

  els.partToggleGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-part]");
    if (!btn) return;
    togglePart(btn.dataset.part);
  });

  els.gradeOptions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tier]");
    if (!btn) return;
    state.tier = btn.dataset.tier;
    syncUI();
  });

  els.addonOptions.addEventListener("change", (e) => {
    const input = e.target.closest("[data-addon]");
    if (!input) return;
    if (input.checked) state.addOns.add(input.dataset.addon);
    else state.addOns.delete(input.dataset.addon);
    syncUI();
  });

  els.privacyConsent.addEventListener("change", () => {
    state.privacyAccepted = els.privacyConsent.checked;
    if (state.privacyAccepted) els.privacyError.hidden = true;
  });

  els.btnCopyOnly.addEventListener("click", async () => {
    const ok = await copyTextSafe(buildLineSummary(calculateQuote(state)));
    showToast(ok ? "已複製估價摘要！" : "瀏覽器限制剪貼簿，請展開上方預覽手動複製");
  });

  els.btnLineCta.addEventListener("click", async () => {
    if (!els.privacyConsent.checked) {
      els.privacyError.hidden = false;
      els.privacyLabel.classList.remove("is-shake");
      void els.privacyLabel.offsetWidth;
      els.privacyLabel.classList.add("is-shake");
      els.privacyConsent.focus();
      els.privacyLabel.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const ok = await copyTextSafe(buildLineSummary(calculateQuote(state)));
    showToast(
      ok
        ? "已複製估價摘要！即將開啟 LINE，貼上傳送並附上實車照即可確認檔期。"
        : "即將開啟 LINE，請展開上方摘要手動複製貼上。"
    );
    setTimeout(() => {
      window.open(DEMO_CONFIG.lineUrl, "_blank", "noopener,noreferrer");
    }, 320);
  });
}

hydrateBranding();
restoreStateFromHash();
bindEvents();
syncUI();
renderBrandList("");
renderModelList("");
initStickyObserver();
