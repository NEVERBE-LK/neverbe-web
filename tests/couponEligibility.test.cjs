const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");

function loadTs(relative) {
  const filename = path.resolve(root, relative);
  const rawSource = fs.readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(rawSource, {
    fileName: filename,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const fn = new Function("require", "module", "exports", compiled.outputText);
  fn((id) => require(id), mod, mod.exports);
  return mod.exports;
}

const { evaluateCouponEligibility } = loadTs("utils/couponEligibility.ts");

const baseCoupon = {
  id: "CPN00002",
  code: "XMAS10",
  name: "Christmas 10% Off",
  discountType: "PERCENTAGE",
  discountValue: 10,
  maxDiscount: 1500,
  minOrderAmount: 5000,
  excludedProducts: ["ITM00033"],
  usageLimit: 300,
  usageCount: 0,
  isActive: true,
  startDate: "2026-12-07T00:00:00Z",
  endDate: "2026-12-31T18:29:59Z",
  createdAt: "",
  updatedAt: "",
};

const shoeItem = {
  itemId: "ITM00022",
  variantId: "VA0001",
  size: "42",
  quantity: 1,
  price: 7990,
  discount: 0,
  itemType: "product",
  maxQuantity: 10,
  name: "Court Sneaker",
  thumbnail: "",
  category: "Casual Shoes",
};

test("marks eligible coupon as supported with formatted percentage benefit", () => {
  const res = evaluateCouponEligibility(baseCoupon, [shoeItem], 7990);
  assert.equal(res.supported, true);
  assert.equal(res.benefitLabel, "10% Off (Max Rs. 1,500)");
});

test("marks coupon unsupported when cart is below minimum order amount", () => {
  const lowItem = { ...shoeItem, price: 3990 };
  const res = evaluateCouponEligibility(baseCoupon, [lowItem], 3990);
  assert.equal(res.supported, false);
  assert.equal(res.reason, "Add Rs. 1,010 more");
});

test("marks category and min-quantity restricted coupon unsupported on non-matching cart", () => {
  const slideCoupon = {
    ...baseCoupon,
    code: "SLIDE500",
    discountType: "FIXED",
    discountValue: 500,
    minOrderAmount: 5500,
    minQuantity: 2,
    applicableCategories: ["Sandals & Slippers & Slides"],
  };

  const singleRes = evaluateCouponEligibility(slideCoupon, [shoeItem], 7990);
  assert.equal(singleRes.supported, false);
  assert.equal(singleRes.reason, "Requires 2+ items");

  const twoShoes = [{ ...shoeItem, quantity: 2 }];
  const catRes = evaluateCouponEligibility(slideCoupon, twoShoes, 15980);
  assert.equal(catRes.supported, false);
  assert.equal(catRes.reason, "Sandals & Slippers & Slides only");

  const twoSlides = [
    { ...shoeItem, quantity: 2, price: 3500, category: "Sandals & Slippers & Slides" },
  ];
  const okRes = evaluateCouponEligibility(slideCoupon, twoSlides, 7000);
  assert.equal(okRes.supported, true);
  assert.equal(okRes.benefitLabel, "Rs. 500 Off");
});

test("blocks all coupons when bag contains a combo item or excluded-only cart", () => {
  const comboCart = [{ ...shoeItem, isComboItem: true, comboId: "CMB00001" }];
  const comboRes = evaluateCouponEligibility(baseCoupon, comboCart, 7990);
  assert.equal(comboRes.supported, false);
  assert.equal(comboRes.reason, "Cannot combine with bundles");

  const excludedOnly = [{ ...shoeItem, itemId: "ITM00033" }];
  const excludedRes = evaluateCouponEligibility(baseCoupon, excludedOnly, 5980);
  assert.equal(excludedRes.supported, false);
  assert.equal(excludedRes.reason, "Excluded on selected item(s)");
});

test("greys out coupon with server rejection reason when returned by API", () => {
  const firstOrderCoupon = {
    ...baseCoupon,
    code: "NEW10",
    firstOrderOnly: true,
    minOrderAmount: 0,
  };
  const res = evaluateCouponEligibility(firstOrderCoupon, [shoeItem], 7990, {
    serverRejectionReason: "This coupon is only valid for first-time orders",
  });
  assert.equal(res.supported, false);
  assert.equal(res.reason, "This coupon is only valid for first-time orders");
});
