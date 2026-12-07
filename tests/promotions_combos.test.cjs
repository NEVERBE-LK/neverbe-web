const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");

function resolveTsPath(basePath) {
  for (const candidate of [basePath, `${basePath}.ts`, `${basePath}.tsx`]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return basePath;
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

test("bagSlice separates regular items from combo items of the same SKU and tracks free shipping flags", () => {
  setupLocalStorageMock();
  const bag = loadTs("redux/bagSlice/bagSlice.ts");
  let state = bag.default(undefined, { type: "init" });
  state = bag.default(state, bag.initializeBag());

  const regular = {
    itemId: "ITM-1",
    variantId: "VAR-1",
    size: "41",
    quantity: 1,
    price: 8000,
    bPrice: 4000,
    name: "Runner",
    thumbnail: "/a.png",
    discount: 0,
    itemType: "product",
    maxQuantity: 10,
  };
  const comboItem = {
    ...regular,
    discount: 2000,
    itemType: "combo",
    comboId: "CMB-1",
    comboName: "Starter Combo",
    isComboItem: true,
  };

  state = bag.default(state, bag.addToBag(regular));
  state = bag.default(state, bag.addMultipleToBag([comboItem]));
  assert.equal(state.bag.length, 2, "regular and combo items with same SKU must remain separate");

  // Updating quantity affects only regular line
  state = bag.default(state, bag.updateQuantity({ ...regular, quantity: 3 }));
  assert.equal(state.bag.find((i) => !i.isComboItem).quantity, 3);
  assert.equal(state.bag.find((i) => i.isComboItem).quantity, 1);

  // Removing regular item leaves combo item intact
  state = bag.default(state, bag.removeFromBag(regular));
  assert.equal(state.bag.length, 1);
  assert.equal(state.bag[0].isComboItem, true);

  // Coupon & promo free-shipping flags are tracked and cleared cleanly
  state = bag.default(
    state,
    bag.applyCoupon({ code: "FREESHIP", discount: 0, freeShipping: true }),
  );
  assert.equal(state.couponFreeShipping, true);

  state = bag.default(
    state,
    bag.applyPromotions([
      { id: "PRM-SHIP", name: "Free Ship", discount: 0, isFreeShipping: true },
    ]),
  );
  assert.equal(state.promoFreeShipping, true);
  assert.equal(state.promotionDiscount, 0);

  state = bag.default(state, bag.clearBag());
  assert.equal(state.bag.length, 0);
  assert.equal(state.couponFreeShipping, false);
  assert.equal(state.promoFreeShipping, false);
});

test("pricing treats SPECIFIC_PRODUCT percentage sales differently from threshold-gated promos", () => {
  const pricing = loadTs("utils/pricing.ts");
  const shoe = {
    id: "ITM-1",
    sellingPrice: 10000,
    marketPrice: 12000,
    discount: 10,
  };

  const directTargetedPromo = {
    type: "PERCENTAGE",
    conditions: [{ type: "SPECIFIC_PRODUCT", value: "ITM-1" }],
    actions: [{ value: 25 }],
  };
  assert.equal(pricing.hasConditions(directTargetedPromo), false);
  assert.equal(pricing.calculateFinalPrice(shoe, directTargetedPromo), 7500);
  assert.equal(pricing.getDiscountType(shoe, directTargetedPromo), "promotion");

  const thresholdPromo = {
    type: "PERCENTAGE",
    conditions: [
      { type: "SPECIFIC_PRODUCT", value: "ITM-1" },
      { type: "MIN_QUANTITY", value: 2 },
    ],
    actions: [{ value: 50 }],
  };
  assert.equal(pricing.hasConditions(thresholdPromo), true);
  assert.equal(pricing.calculateFinalPrice(shoe, thresholdPromo, false), 9000);
  assert.equal(pricing.getDiscountType(shoe, thresholdPromo, false), "item");
});

test("evaluateCartPromotions matches server targeting, BOGO, scaling MIN_QUANTITY, stacking, and FREE_SHIPPING", () => {
  const engine = loadTs("utils/promoEngine.ts");
  const slide = {
    itemId: "ITM_SLIDE",
    variantId: "VAR_1",
    size: "40",
    quantity: 2,
    price: 3000,
    bPrice: 1500,
    name: "Slide",
    thumbnail: "/s.png",
    discount: 0,
    itemType: "product",
    maxQuantity: 10,
  };
  const unrelatedShoe = {
    itemId: "ITM_SHOE",
    variantId: "VAR_2",
    size: "41",
    quantity: 1,
    price: 8000,
    bPrice: 4000,
    name: "Runner",
    thumbnail: "/r.png",
    discount: 1600, // 20% item discount
    itemType: "product",
    maxQuantity: 10,
  };

  const promos = [
    {
      id: "PRM_SLIDE",
      name: "Buy 1 Slide Get 1 Free",
      description: "",
      type: "PERCENTAGE",
      priority: 10,
      stackable: true,
      conditions: [
        { type: "SPECIFIC_PRODUCT", value: "ITM_SLIDE", variantMode: "ALL_VARIANTS" },
        { type: "MIN_QUANTITY", value: 2 },
      ],
      actions: [{ type: "PERCENTAGE_OFF", value: 50 }],
    },
    {
      id: "PRM_SHIP",
      name: "Free Island Delivery",
      description: "",
      type: "FREE_SHIPPING",
      priority: 5,
      stackable: true,
      conditions: [{ type: "MIN_AMOUNT", value: 5000 }],
      actions: [{ type: "FREE_SHIPPING", value: 0 }],
    },
  ];

  // Only 1 slide + 1 unrelated shoe: PRM_SLIDE must NOT trigger!
  const oneSlide = { ...slide, quantity: 1 };
  const singleRes = engine.evaluateCartPromotions(
    promos,
    [oneSlide, unrelatedShoe],
    3000 + (8000 - 1600),
  );
  assert.equal(singleRes.winners.some((w) => w.id === "PRM_SLIDE"), false);
  assert.equal(singleRes.winners.some((w) => w.id === "PRM_SHIP"), true);
  assert.equal(
    singleRes.winners.find((w) => w.id === "PRM_SHIP").discount,
    0,
    "FREE_SHIPPING must NOT subtract a fake amount like 400 from item subtotal",
  );

  // 2 slides + 1 shoe: PRM_SLIDE discounts ONLY the 2 slides (50% of 6000 = 3000) + free shipping stacks cleanly!
  const twoSlidesRes = engine.evaluateCartPromotions(
    promos,
    [slide, unrelatedShoe],
    6000 + (8000 - 1600),
  );
  const slideWinner = twoSlidesRes.winners.find((w) => w.id === "PRM_SLIDE");
  assert.equal(slideWinner.discount, 3000);
  assert.equal(twoSlidesRes.winners.find((w) => w.id === "PRM_SHIP").isFreeShipping, true);

  // Anti-double-dipping: item already has 1600 discount, 30% promo gross = 2400 -> net extra = 800
  const stackCheck = engine.evaluateCartPromotions(
    [
      {
        id: "PRM_SHOE",
        name: "30% Off Shoe",
        description: "",
        type: "PERCENTAGE",
        priority: 10,
        stackable: false,
        conditions: [{ type: "SPECIFIC_PRODUCT", value: "ITM_SHOE" }],
        actions: [{ type: "PERCENTAGE_OFF", value: 30 }],
      },
    ],
    [unrelatedShoe],
    6400,
  );
  assert.equal(stackCheck.winners[0].discount, 800);
});
