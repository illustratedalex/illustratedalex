import assert from "node:assert/strict";
import test from "node:test";
import {
  cylindricalSourceX,
  desaturateInk,
  knockOutLightBackground,
} from "../lib/try-on-ink.ts";

test("light paper becomes transparent and dark ink stays", () => {
  const data = new Uint8ClampedArray([
    250, 250, 248, 255, // paper
    20, 18, 16, 255, // ink
  ]);
  knockOutLightBackground({ data, width: 2, height: 1 });
  assert.equal(data[3], 0);
  assert.equal(data[7], 255);
  assert.equal(data[4], 20);
});

test("black and grey conversion keeps alpha and drops color", () => {
  const data = new Uint8ClampedArray([200, 40, 40, 180]);
  desaturateInk({ data, width: 1, height: 1 });
  assert.equal(data[0], data[1]);
  assert.equal(data[1], data[2]);
  assert.equal(data[3], 180);
});

test("wrap leaves the center still and compresses the edges", () => {
  assert.equal(cylindricalSourceX(50, 101, 0), 50);
  assert.equal(cylindricalSourceX(0, 101, 0.7), 0);
  assert.equal(cylindricalSourceX(100, 101, 0.7), 100);
  assert.notEqual(cylindricalSourceX(10, 101, 0.7), 10);
});
