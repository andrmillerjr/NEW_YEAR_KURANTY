// Run with node --test test-time.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const { NewYearClock, countdown, stageAt } = require("./time.js");

test("midnight in all eleven Russian time zones", () => {
  const regions = ["Europe/Kaliningrad", "Europe/Moscow", "Europe/Samara", "Asia/Yekaterinburg",
    "Asia/Omsk", "Asia/Novosibirsk", "Asia/Irkutsk", "Asia/Yakutsk", "Asia/Vladivostok",
    "Asia/Magadan", "Asia/Kamchatka"];
  regions.forEach((zone, i) => {
    const clock = new NewYearClock(zone);
    const midnight = Date.UTC(2027, 0, 1, -(i+2));
    assert.deepEqual(clock.read(midnight-1), {time:"23:59:59", target:midnight, year:2027});
    assert.deepEqual(clock.read(midnight), {time:"00:00:00", target:midnight, year:2027});
    assert.equal(clock.read(midnight+3599999).target, midnight);
    assert.equal(clock.read(midnight+3600000).year, 2028);
  });
});

test("handles fractional offsets, daylight saving, and leap years", () => {
  const cases = [
    ["Asia/Kathmandu", Date.UTC(2027, 0, 1, -6, 15)],
    ["America/New_York", Date.UTC(2027, 0, 1, 5)],
    ["Australia/Adelaide", Date.UTC(2027, 0, 1, -11, 30)]
  ];
  for (const [zone, midnight] of cases) {
    const c = new NewYearClock(zone);
    assert.equal(c.read(Date.UTC(2026, 6, 5)).target, midnight);
    assert.equal(c.read(midnight-1).time, "23:59:59");
  }
  const leap = Date.UTC(2028,0,1,1);
  assert.deepEqual(countdown(new NewYearClock("UTC").read(leap).target-leap), ["365","23","00","00"]);
});

test("countdown rounds up and switches scenes without losing the last second", () => {
  assert.deepEqual(countdown(300000), ["00","00","05","00"]);
  assert.deepEqual(countdown(1), ["00","00","00","01"]);
  assert.deepEqual(countdown(-1), ["00","00","00","00"]);
  assert.equal(stageAt(300001), "countdown");
  assert.equal(stageAt(300000), "final");
  assert.equal(stageAt(10000), "last");
  assert.equal(stageAt(1), "last");
  assert.equal(stageAt(0), "film");
  assert.equal(stageAt(-62000), "film");
  assert.equal(stageAt(-62340), "greeting");
  assert.equal(stageAt(-7000,true), "greeting");
});
test("anthem follows the bells unless disabled or skipped", () => {
  assert.equal(stageAt(-62339,false,true),"film");
  assert.equal(stageAt(-62340,false,true),"anthem");
  assert.equal(stageAt(-62340,false,false),"greeting");
  assert.equal(stageAt(-62340,true,true),"greeting");
  assert.equal(stageAt(-279740,false,true),"greeting");
});
