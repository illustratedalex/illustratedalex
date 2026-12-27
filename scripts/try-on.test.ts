import assert from "node:assert/strict";
import test from "node:test";
import {
  cylindricalSourceX,
  desaturateInk,
  knockOutLightBackground,
  fitScale,
  clampScale,
  normalizeRotation,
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

test("synthetic flash sheet: white paper disappears, black lines and saturated red survive", () => {
  const width = 64, height = 64;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    const radius = Math.hypot(x - 32, y - 32);
    data.set(radius < 12 ? [210, 25, 35, 255] : radius < 16 ? [20,20,20,255] : [250,250,250,255], i);
  }
  knockOutLightBackground({ data, width, height });
  assert.equal(data[3], 0);
  assert.deepEqual(Array.from(data.slice((32*width+32)*4,(32*width+32)*4+4)), [210,25,35,255]);
  assert.equal(data[(32*width+46)*4+3], 255);
});
test("small design and portrait or landscape body fit to the same initial relative size", () => {
  for (const [w,h,dw,dh] of [[1200,1600,64,32],[1600,1200,1600,800],[600,1600,300,1200]]) {
    assert.ok(Math.abs(fitScale(w,h,dw,dh)*Math.max(dw,dh)-Math.min(w,h)*0.55)<0.00001);
  }
});
test("pinch and slider share bounds; rotation stays in slider range", () => {
  assert.equal(clampScale(0.001), 0.05);
  assert.equal(clampScale(8), 5);
  assert.equal(clampScale(1.3), 1.3);
  assert.ok(Math.abs(normalizeRotation(3*Math.PI/2)+Math.PI/2)<1e-10);
  assert.ok(Math.abs(normalizeRotation(-3*Math.PI/2)-Math.PI/2)<1e-10);
});
test("already-transparent pixels and softly shaded paper", () => {
  const data = new Uint8ClampedArray([0,0,0,0, 218,218,218,255, 32,32,32,200]);
  knockOutLightBackground({ data, width: 3, height: 1 });
  assert.equal(data[3],0);
  assert.ok(data[7]>0 && data[7]<255);
  assert.equal(data[11],200);
});
