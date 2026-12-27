// January 1 midnight is a wall-clock time in the selected IANA zone.
// Cache its UTC instant. Always subtract the current clock, even after sleep.
class NewYearClock {
  constructor(zone) {
    this.zone = zone;
    this.format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    });
    this.lastSecond = null;
  }

  parts(ms) {
    const values = {};
    for (const {type, value} of this.format.formatToParts(ms)) {
      if (type !== "literal") values[type] = Number(value);
    }
    return values;
  }

  midnight(year) {
    const target = Date.UTC(year, 0, 1);
    let at = target;
    for (let i = 0; i < 3; i++) {
      const p = this.parts(at);
      const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
      if (wall === target) break;
      at += target - wall;
    }
    return at;
  }

  read(ms) {
    const second = Math.floor(ms / 1000);
    if (this.lastSecond === second) return this.snapshot;
    this.lastSecond = second;
    const p = this.parts(ms);
    // Keep the chimes and greeting available throughout the first hour.
    const celebrating = p.month === 1 && p.day === 1 && p.hour === 0;
    const year = celebrating ? p.year : p.year + 1;
    if (this.snapshot?.year !== year) this.target = this.midnight(year);
    this.snapshot = {
      year, target: this.target,
      time: [p.hour, p.minute, p.second].map(twoDigits).join(":")
    };
    return this.snapshot;
  }
}

function twoDigits(n) {
  return String(n).padStart(2, "0");
}

function countdown(delta) {
  const total = Math.max(0, Math.ceil(delta / 1000));
  return [Math.floor(total / 86400), Math.floor(total / 3600) % 24,
    Math.floor(total / 60) % 60, total % 60].map(twoDigits);
}

function stageAt(delta, played, anthem = false) {
  if (delta > 300000) return "countdown";
  if (delta > 10000) return "final";
  if (delta > 0) return "last";
  if (delta > -62340 && !played) return "film";
  if (anthem && !played && delta > -279740) return "anthem";
  return "greeting";
}

if (typeof module !== "undefined") module.exports = {NewYearClock, countdown, stageAt};
