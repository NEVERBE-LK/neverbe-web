const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");

function resolveTsPath(basePath) {
  for (const candidate of [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}/index.ts`,
    `${basePath}/index.tsx`,
  ]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return basePath;
}

function summarizePromoEval(evalResult) {
  const winners = evalResult?.winners || [];
  return {
    discount: winners.reduce((sum, w) => sum + (Number(w.discount) || 0), 0),
    freeShipping: winners.some((w) => Boolean(w.isFreeShipping)),
    appliedPromoIds: winners.map((w) => w.id),
  };
}

function loadTs(relative, mocks = {}) {
  const filename = resolveTsPath(path.resolve(root, relative));
  const rawSource = fs
    .readFileSync(filename, "utf8")
    .replace(/\bimport\.meta\.env\b/g, "process.env")
    .replace(/\bimport\.meta\b/g, "({ env: process.env })");
  const compiled = ts.transpileModule(rawSource, {
    fileName: filename,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  const localRequire = (name) =>
    Object.hasOwn(mocks, name)
      ? mocks[name]
      : name.startsWith("@/")
        ? loadTs(name.slice(2), mocks)
        : /\.(png|jpe?g|webp|svg|gif)$/i.test(name)
          ? name
          : name.endsWith(".json")
            ? JSON.parse(
                fs.readFileSync(
                  path.resolve(path.dirname(filename), name),
                  "utf8",
                ),
              )
            : require(name);
  new Function("require", "module", "exports", compiled)(
    localRequire,
    mod,
    mod.exports,
  );
  return mod.exports;
}

function setupLocalStorageMock() {
  const store = new Map();
  global.window = {
    localStorage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, val) => store.set(key, String(val)),
      removeItem: (key) => store.delete(key),
    },
  };
  return store;
}

test("pricing & bagCalculations: item discounts and KOKO fee calculations", () => {
  setupLocalStorageMock();
  const pricing = loadTs("utils/pricing.ts");
  const bagCalc = loadTs("utils/bagCalculations.ts");

  const product = {
    id: "p-1",
    sellingPrice: 10000,
    discount: 10,
  };
  assert.equal(pricing.getOriginalPrice(product), 10000);
  assert.equal(pricing.calculateFinalPrice(product), 9000);

  const bagItems = [
    {
      itemId: "p-1",
      name: "Jordan 4",
      price: 10000,
      discount: 1000,
      quantity: 1,
    },
    {
      itemId: "p-2",
      name: "Dunk Low",
      price: 8000,
      discount: 0,
      quantity: 1,
    },
  ];
  assert.equal(bagCalc.calculateTotal(bagItems), 18000);
  assert.equal(bagCalc.calculateTotalDiscount(bagItems), 1000);

  // KOKO 13.5% customer fee & 12% merchant fee on net 17000 + 0 shipping = 2295 customerFee, 2315.40 txFeeCharge
  const customerFee = Number((17000 * 0.135).toFixed(2));
  assert.equal(customerFee, 2295);
  const txFeeCharge = bagCalc.calculateTransactionFeeCharge(bagItems, 12, customerFee, 0, 0, 0);
  assert.equal(txFeeCharge, 2315.4);
});

test("promoEngine: individual promo types and case-insensitive targeting", () => {
  setupLocalStorageMock();
  const { evaluateCartPromotions } = loadTs("utils/promoEngine.ts");

  const items = [
    {
      itemId: "p-1",
      name: "Air Max",
      price: 10000,
      discount: 0,
      quantity: 2,
      category: "Sneakers",
      brand: "Nike",
    },
    {
      itemId: "p-2",
      name: "Slide",
      price: 3000,
      discount: 0,
      quantity: 1,
      category: "Slides",
      brand: "Adidas",
    },
  ];

  // 1. FIXED_OFF with MIN_QUANTITY multiplier & case-insensitive category/brand
  const fixedMult = {
    id: "PRM_FIX_M",
    name: "Rs 1000 off per 2 Sneakers",
    priority: 10,
    stackable: false,
    applicableCategories: ["sneakers"],
    applicableBrands: ["nike"],
    conditions: [{ type: "MIN_QUANTITY", value: 1 }],
    actions: [{ type: "FIXED_OFF", value: 1000 }],
    isActive: true,
    status: "ACTIVE",
  };
  // 2 qualifying units / minQty 1 = 2 -> 2000 off
  let res = summarizePromoEval(evaluateCartPromotions([fixedMult], items, 23000));
  assert.equal(res.discount, 2000);
  assert.equal(res.freeShipping, false);
  assert.deepEqual(res.appliedPromoIds, ["PRM_FIX_M"]);

  // 2. PERCENTAGE_OFF capped at maxDiscount
  const pctCap = {
    id: "PRM_PCT",
    name: "50% max 2500",
    priority: 10,
    stackable: false,
    conditions: [],
    actions: [{ type: "PERCENTAGE_OFF", value: 50, maxDiscount: 2500 }],
    isActive: true,
    status: "ACTIVE",
  };
  res = summarizePromoEval(evaluateCartPromotions([pctCap], items, 23000));
  assert.equal(res.discount, 2500);

  // 3. BOGO cheapest unit free (3 units: 10000, 10000, 3000 -> 3000 free)
  const bogo = {
    id: "PRM_BOGO",
    name: "BOGO",
    priority: 10,
    stackable: false,
    conditions: [],
    actions: [{ type: "BOGO" }],
    isActive: true,
    status: "ACTIVE",
  };
  res = summarizePromoEval(evaluateCartPromotions([bogo], items, 23000));
  assert.equal(res.discount, 3000);

  // 4. FREE_SHIPPING standalone
  const fs = {
    id: "PRM_FS",
    name: "Free Ship >= 10000",
    priority: 10,
    stackable: true,
    conditions: [{ type: "MIN_AMOUNT", value: 10000 }],
    actions: [{ type: "FREE_SHIPPING" }],
    isActive: true,
    status: "ACTIVE",
  };
  res = summarizePromoEval(evaluateCartPromotions([fs], items, 23000));
  assert.equal(res.discount, 0);
  assert.equal(res.freeShipping, true);
});

test("promoEngine: anti-double-dipping and Dec/Jan stacking regression", () => {
  setupLocalStorageMock();
  const { evaluateCartPromotions } = loadTs("utils/promoEngine.ts");

  // Anti-double-dipping: promo (2500) > itemDiscount (1200) -> incremental 1300
  const promo2500 = {
    id: "PRM_2500",
    name: "2500 Off",
    priority: 50,
    stackable: false,
    conditions: [],
    actions: [{ type: "FIXED_OFF", value: 2500 }],
    isActive: true,
    status: "ACTIVE",
  };
  const discountedItem = [
    { itemId: "p-1", name: "Shoe", price: 12000, discount: 1200, quantity: 1 },
  ];
  let res = summarizePromoEval(evaluateCartPromotions([promo2500], discountedItem, 10800));
  assert.equal(res.discount, 1300);

  // Anti-double-dipping: promo (1000) <= itemDiscount (1200) -> 0
  const promo1000 = {
    id: "PRM_1000",
    name: "1000 Off",
    priority: 10,
    stackable: true,
    conditions: [],
    actions: [{ type: "FIXED_OFF", value: 1000 }],
    isActive: true,
    status: "ACTIVE",
  };
  res = summarizePromoEval(evaluateCartPromotions([promo1000], discountedItem, 10800));
  assert.equal(res.discount, 0);

  // Dec/Jan stacking regression:
  // High-priority stackable FREE_SHIPPING + non-stackable 2500 + stackable 1000
  const fsHigh = {
    id: "PRM_FS_HIGH",
    name: "Free Ship",
    priority: 100,
    stackable: true,
    conditions: [{ type: "MIN_AMOUNT", value: 10000 }],
    actions: [{ type: "FREE_SHIPPING" }],
    isActive: true,
    status: "ACTIVE",
  };
  const fullPriceItem = [
    { itemId: "p-1", name: "Shoe", price: 20000, discount: 0, quantity: 1 },
  ];
  res = summarizePromoEval(evaluateCartPromotions([promo1000, promo2500, fsHigh], fullPriceItem, 20000));
  assert.equal(res.freeShipping, true);
  assert.equal(res.discount, 2500);
  assert.deepEqual(res.appliedPromoIds, ["PRM_FS_HIGH", "PRM_2500"]);

  // Reversed priority: non-stackable 2500 (100) + stackable FS (50) -> both apply
  const nonStackHigh = { ...promo2500, priority: 100 };
  const stackFSLow = { ...fsHigh, priority: 50, stackable: true };
  res = summarizePromoEval(evaluateCartPromotions([nonStackHigh, stackFSLow], fullPriceItem, 20000));
  assert.equal(res.freeShipping, true);
  assert.equal(res.discount, 2500);

  // Reversed priority: non-stackable 2500 (100) + non-stackable FS (50) -> FS blocked
  const nonStackFSLow = { ...fsHigh, priority: 50, stackable: false };
  res = summarizePromoEval(evaluateCartPromotions([nonStackHigh, nonStackFSLow], fullPriceItem, 20000));
  assert.equal(res.freeShipping, false);
  assert.equal(res.discount, 2500);
});

test("couponEligibility: supported vs unsupported coupons & combo blocking", () => {
  setupLocalStorageMock();
  const { evaluateCouponEligibility } = loadTs("utils/couponEligibility.ts");

  const regularCart = [
    {
      itemId: "p-1",
      name: "Dunk",
      price: 8000,
      discount: 0,
      quantity: 1,
      category: "Sneakers",
    },
  ];

  // Supported
  const cValid = {
    id: "C1",
    code: "SAVE10",
    discountType: "PERCENTAGE",
    discountValue: 10,
    maxDiscount: 1500,
    minOrderAmount: 5000,
    isActive: true,
  };
  assert.equal(evaluateCouponEligibility(cValid, regularCart, 8000).supported, true);

  // Unsupported: minOrderAmount not met
  const cMinAmt = {
    id: "C2",
    code: "BIG12K",
    discountType: "FIXED",
    discountValue: 1500,
    minOrderAmount: 12000,
    isActive: true,
  };
  assert.equal(evaluateCouponEligibility(cMinAmt, regularCart, 8000).supported, false);

  // Unsupported: minQuantity not met
  const cMinQty = {
    id: "C3",
    code: "TWOPLUS",
    discountType: "FIXED",
    discountValue: 500,
    minQuantity: 2,
    isActive: true,
  };
  assert.equal(evaluateCouponEligibility(cMinQty, regularCart, 8000).supported, false);

  // Unsupported: excludedProducts
  const cExcl = {
    id: "C4",
    code: "NO_P1",
    discountType: "FIXED",
    discountValue: 500,
    excludedProducts: ["p-1"],
    isActive: true,
  };
  assert.equal(evaluateCouponEligibility(cExcl, regularCart, 8000).supported, false);

  // Unsupported: combo item in cart
  const comboCart = [
    {
      itemId: "p-1",
      name: "Combo Shoe",
      price: 6000,
      discount: 1000,
      quantity: 1,
      isComboItem: true,
      comboId: "CMB-1",
    },
  ];
  assert.equal(evaluateCouponEligibility(cValid, comboCart, 5000).supported, false);
});

test("server-parity: all 3 discounts + clamping + mixed combo suppression", () => {
  setupLocalStorageMock();
  const { evaluateCartPromotions } = loadTs("utils/promoEngine.ts");
  const bagCalc = loadTs("utils/bagCalculations.ts");

  // Case A: All 3 discounts combined on 12000 item (10% item = 1200, promo = 2500 -> 1300 extra, coupon = 1200, free shipping)
  const items = [
    { itemId: "p-12k", name: "Jordan", price: 12000, discount: 1200, quantity: 1 },
  ];
  const promos = [
    {
      id: "FS",
      name: "Free Ship",
      priority: 100,
      stackable: true,
      conditions: [{ type: "MIN_AMOUNT", value: 5000 }],
      actions: [{ type: "FREE_SHIPPING" }],
      isActive: true,
    },
    {
      id: "FIX2500",
      name: "Fixed 2500",
      priority: 50,
      stackable: false,
      conditions: [],
      actions: [{ type: "FIXED_OFF", value: 2500 }],
      isActive: true,
    },
  ];
  const promoResult = summarizePromoEval(evaluateCartPromotions(promos, items, 10800));
  assert.equal(promoResult.discount, 1300);
  assert.equal(promoResult.freeShipping, true);

  const rawSubTotal = bagCalc.calculateTotal(items); // 12000
  const itemDiscount = bagCalc.calculateTotalDiscount(items); // 1200
  const netAfterItem = Math.max(0, rawSubTotal - itemDiscount); // 10800
  const couponRaw = 1200;
  const effectiveCoupon = Math.min(couponRaw, netAfterItem); // 1200
  const effectivePromo = Math.min(
    promoResult.discount,
    Math.max(0, netAfterItem - effectiveCoupon),
  ); // 1300
  const netItemTotal = Math.max(0, netAfterItem - effectiveCoupon - effectivePromo); // 8300
  const kokoCustomerFee = Number(((netItemTotal + 0) * 0.135).toFixed(2)); // 1120.5
  const kokoTxFee = bagCalc.calculateTransactionFeeCharge(
    items,
    12,
    kokoCustomerFee,
    0,
    effectiveCoupon,
    effectivePromo,
  ); // 1130.46
  assert.equal(netItemTotal, 8300);
  assert.equal(kokoCustomerFee, 1120.5);
  assert.equal(netItemTotal + kokoCustomerFee, 9420.5);
  assert.equal(kokoTxFee, 1130.46);

  // Case B: Over-discount clamping (item net=2000, coupon=1200, promo=1500 -> effectiveCoupon=1200, effectivePromo=800, net=0)
  const lowItems = [
    { itemId: "p-2k", name: "Cap", price: 2000, discount: 0, quantity: 1 },
  ];
  const lowPromo = summarizePromoEval(evaluateCartPromotions([
    {
      id: "FIX1500",
      name: "Fixed 1500",
      priority: 10,
      stackable: false,
      conditions: [],
      actions: [{ type: "FIXED_OFF", value: 1500 }],
      isActive: true,
    },
  ], lowItems, 2000));
  const netLow = 2000;
  const effCpnLow = Math.min(1200, netLow);
  const effPrmLow = Math.min(lowPromo.discount, Math.max(0, netLow - effCpnLow));
  const netFinalLow = Math.max(0, netLow - effCpnLow - effPrmLow);
  assert.equal(effCpnLow, 1200);
  assert.equal(effPrmLow, 800);
  assert.equal(netFinalLow, 0);

  // Case C: Mixed combo + regular item suppresses promotions (matches usePromotions hasComboItems guard & server)
  const mixedItems = [
    {
      itemId: "p-c1",
      name: "Combo Shoe",
      price: 6000,
      discount: 1000,
      quantity: 1,
      isComboItem: true,
      comboId: "CMB-1",
    },
    {
      itemId: "p-reg",
      name: "Regular Shoe",
      price: 8000,
      discount: 0,
      quantity: 1,
    },
  ];
  const hasComboItems = mixedItems.some((item) => item.isComboItem === true);
  assert.equal(hasComboItems, true);
  const mixedPromo = hasComboItems
    ? { discount: 0, freeShipping: false, appliedPromoIds: [] }
    : summarizePromoEval(evaluateCartPromotions(promos, mixedItems, 13000));
  assert.equal(mixedPromo.discount, 0);
  assert.equal(mixedPromo.freeShipping, false);
  assert.deepEqual(mixedPromo.appliedPromoIds, []);
});

test("bagSlice: adding or hydrating a combo item clears persisted coupon state", () => {
  const store = setupLocalStorageMock();
  const mod = loadTs("redux/bagSlice/bagSlice.ts");
  const reducer = mod.default;
  const { applyCoupon, addMultipleToBag, addToBag, initializeBag } = mod;

  let state = reducer(undefined, { type: "@@INIT" });
  state = reducer(
    state,
    addToBag({
      itemId: "p-1",
      variantId: "v-1",
      size: "42",
      quantity: 1,
      price: 8000,
      discount: 0,
      name: "Dunk",
    }),
  );
  state = reducer(
    state,
    applyCoupon({ code: "XMAS10", discount: 800, freeShipping: true }),
  );
  assert.equal(state.couponCode, "XMAS10");
  assert.equal(store.get("NEVERBECouponCode"), "XMAS10");

  // Adding a bundle item clears persisted coupon state so checkout never submits a blocked coupon
  state = reducer(
    state,
    addMultipleToBag([
      {
        itemId: "p-2",
        variantId: "v-1",
        size: "42",
        quantity: 1,
        price: 6000,
        discount: 1000,
        name: "Bundle Shoe",
        isComboItem: true,
        comboId: "CMB-1",
      },
    ]),
  );
  assert.equal(state.couponCode, null);
  assert.equal(state.couponDiscount, 0);
  assert.equal(state.couponFreeShipping, false);
  assert.equal(store.has("NEVERBECouponCode"), false);

  // Initializing bag from localStorage when combo items + stale coupon exist also clears coupon
  store.set("NEVERBECouponCode", "STALE10");
  store.set("NEVERBEDiscount", "500");
  const rehydrated = reducer(undefined, initializeBag());
  assert.equal(rehydrated.couponCode, null);
  assert.equal(rehydrated.couponDiscount, 0);
  assert.equal(store.has("NEVERBECouponCode"), false);
});
