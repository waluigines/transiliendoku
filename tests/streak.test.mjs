import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { recordStreak, streak, today } from "../js/game.js";

const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
  clear: () => storage.clear(),
  get length() { return storage.size; },
  key: index => [...storage.keys()][index] ?? null
};

const offsetDate = (date, offset) => {
  const result = new Date(date + "T12:00:00Z");
  result.setUTCDate(result.getUTCDate() + offset);
  return result.toISOString().slice(0, 10);
};

beforeEach(() => localStorage.clear());

test("increments once for each consecutive completed grid date", () => {
  const yesterday = offsetDate(today(), -1);
  recordStreak(yesterday);
  assert.equal(streak(), 1);

  recordStreak(today());
  recordStreak(today());

  assert.equal(streak(), 2);
  assert.deepEqual(JSON.parse(localStorage.getItem("transiliendoku:streak")), {
    count: 2,
    lastDate: today()
  });
});

test("starts a new streak after a gap between played grid dates", () => {
  recordStreak(offsetDate(today(), -3));
  recordStreak(offsetDate(today(), -1));

  assert.equal(streak(), 1);
});

test("hides an expired streak and restarts it on the next completed grid", () => {
  recordStreak(offsetDate(today(), -2));
  assert.equal(streak(), 0);

  recordStreak(today());

  assert.equal(streak(), 1);
});

test("does not rewind the streak when an older archive is completed", () => {
  recordStreak(today());
  recordStreak(offsetDate(today(), -1));

  assert.deepEqual(JSON.parse(localStorage.getItem("transiliendoku:streak")), {
    count: 1,
    lastDate: today()
  });
});

test("migrates the existing sequence of completed daily grids", () => {
  const completed = { cells: Array(9).fill("Gare"), rej: Array.from({ length: 9 }, () => []), err: 0 };
  localStorage.setItem(`transiliendoku:${offsetDate(today(), -2)}`, JSON.stringify(completed));
  localStorage.setItem(`transiliendoku:${offsetDate(today(), -1)}`, JSON.stringify(completed));

  assert.equal(streak(), 2);
  assert.deepEqual(JSON.parse(localStorage.getItem("transiliendoku:streak")), {
    count: 2,
    lastDate: offsetDate(today(), -1)
  });
});
