import assert from "node:assert/strict";
import { test } from "node:test";
import { percent, price, readNumber } from "../js/format.js";

test("numbers are written and read the Turkish way", () => {
  assert.equal(price(123456), "1.234,56");
  assert.equal(percent(0.0425), "+%4,25");
  assert.equal(percent(-0.5, { places: 0 }), "−%50");
  assert.deepEqual(["1.234,50", "1234,5", "161.8", "5.000", "12 ₺"].map(readNumber), [1234.5, 1234.5, 161.8, 5000, 12]);
  assert.ok(Number.isNaN(readNumber("abc")) && Number.isNaN(readNumber("")));
});
