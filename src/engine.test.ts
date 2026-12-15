import { describe, expect, it } from "vitest";
import { Plant, testCases } from "./engine";

describe("Virtual first-pass panel", () => {
  it.each(testCases())("$name", ({ expected, actual, pass }) => {
    expect(pass, "Expected " + expected + ", observed " + actual).toBe(true);
  });
});

describe("Process and trip recovery", () => {
  it("raises temperature and pressure warnings before excess firing trips the unit", () => {
    const p = new Plant();
    p.fault("disturbance");
    for (let i = 0; i < 60; i++) p.tick();
    expect(p.alarms.map((a) => a.id)).toEqual(["TAH-201", "PAH-201"]);
    expect(p.running).toBe(true);
    for (let i = 0; i < 100; i++) p.tick();
    expect(p.trip).toBe("High steam pressure");
    p.resetTrip();
    expect(p.running).toBe(false);
    expect(p.trip).toBeTruthy();
  });
  it("inhibits early restart and requires a distinct start after reset", () => {
    const p = new Plant();
    p.scenario("heat");
    p.resetTrip();
    expect(p.trip).toBeTruthy();
    for (let i = 0; i < 50; i++) p.tick();
    p.start();
    expect(p.running).toBe(false);
    p.resetTrip();
    expect(p.running).toBe(false);
    p.start();
    expect(p.running).toBe(true);
    for (let i = 0; i < 1500; i++) p.tick();
    expect(p.load).toBeCloseTo(150, 0);
  });
  it("uses standby makeup for low level only with good feed and sensing", () => {
    const p = new Plant();
    p.scenario("low");
    expect(p.feed).toBeCloseTo(40);
    p.fault("pumpFault");
    expect(p.feed).toBe(0);
    p.fault("pumpFault");
    p.fault("sensorFault");
    expect(p.feed).toBe(0);
    p.fault("sensorFault");
    for (let i = 0; i < 300; i++) p.tick();
    expect(p.level).toBeCloseTo(30, 0);
    expect(p.feed).toBe(0);
    expect(p.running).toBe(false);
  });
  it("prevents manual overfill and drains to the recovery band", () => {
    const p = new Plant();
    p.setAuto(false);
    p.manual = 100;
    for (let i = 0; i < 900; i++) p.tick();
    expect(p.trip).toBe("High-high drum level");
    expect(p.level).toBeCloseTo(75, 0);
    expect(p.drain).toBe(0);
  });
  it("decays to warm standby after an operator stop", () => {
    const p = new Plant();
    p.stop();
    for (let i = 0; i < 1200; i++) p.tick();
    expect(p.load).toBe(0);
    expect(p.pressure).toBeCloseTo(85, 1);
    expect(p.temp).toBeCloseTo(400, 1);
    expect(p.trip).toBe("");
  });
});
