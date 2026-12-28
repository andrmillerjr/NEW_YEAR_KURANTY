"use strict";

const $ = id => document.getElementById(id);
const root = document.documentElement;
const film = $("film");
const strings = {
  ru: {
    remind: "Напомнить в 23:50", share: "Отправить друзьям", copied: "Ссылка скопирована",
    shareText: "Бой курантов в вашу полночь, а не в московскую. Откройте 31 декабря в 23:55 и включите звук:",
    relayText: "У нас уже 2027! Передаю куранты дальше, они пробьют и в вашу полночь:",
    anthem: "Гимн после курантов", music: "Гимн России в исполнении Президентского оркестра (2001).",
    title: "До Нового года", happy: "С Новым годом!", wish: "Загадайте желание",
    days: "дней", hours: "часов", minutes: "минут", seconds: "секунд", zoneTitle: "Часовой пояс",
    on: "Звук включён", enable: "Включить звук", disable: "Выключить звук", replay: "Слушать ещё раз",
    preview: "Репетиция", leave: "Выйти из репетиции", skip: "К открытке", about: "О проекте",
    expand: "На весь экран", shrink: "Свернуть", close: "Закрыть", film: "Спасская башня в полночь",
    noSound: "Не удалось запустить звук. Нажмите ещё раз.", noVideo: "Видео недоступно. Звон прозвучит, если включён звук.",
    noFull: "В этом браузере полноэкранный режим недоступен.", ready: "Звук включён. Куранты прозвучат в полночь.",
    snowOn: "Включить снег", snowOff: "Остановить снег", local: "Моё время",
    intro: "В 23:55 начинается пятиминутный отсчёт. В полночь звучат перезвон курантов Спасской башни и двенадцать ударов колокола.",
    soundTip: "Заранее нажмите «Включить звук», проверьте громкость и оставьте вкладку активной.",
    previewTip: "Режим «Репетиция» воспроизводит последние десять секунд отсчёта и бой курантов.",
    accuracy: "Отсчёт ведётся по часам устройства. Для выбора часового пояса нажмите на название города.",
    credit: "Видео и звук записаны 1 января 2025 года. Источник —"
  },
  en: {
    remind: "Remind me at 23:50", share: "Share", copied: "Link copied",
    shareText: "Kremlin chimes at your own midnight. Open on 31 December at 23:55 and turn the sound on:",
    relayText: "It is already 2027 here! Passing the chimes on, they will ring at your midnight too:",
    anthem: "Anthem after chimes", music: "Russian anthem, Presidential Orchestra (2001).",
    title: "Countdown to", happy: "Happy New Year!", wish: "Make a wish",
    days: "days", hours: "hours", minutes: "minutes", seconds: "seconds", zoneTitle: "Time zone",
    on: "Sound on", enable: "Enable sound", disable: "Mute", replay: "Play again",
    preview: "Rehearse", leave: "Exit rehearsal", skip: "Skip to greeting", about: "About",
    expand: "Full screen", shrink: "Exit full screen", close: "Close", film: "Spasskaya Tower at midnight",
    noSound: "Unable to start sound. Tap to try again.", noVideo: "Video unavailable. The bells will still play if sound is on.",
    noFull: "Full screen is unavailable in this browser.", ready: "Sound is on. The bells will play at midnight.",
    snowOn: "Start snow", snowOff: "Stop snow", local: "My time",
    intro: "At 23:55 the final five minutes begin. The opening chime marks midnight, followed by twelve deep strikes. Just the Spasskaya Tower and its bells.",
    soundTip: "Select “Enable sound” ahead of time. You’ll hear one test strike. Check the volume and keep this page on screen.",
    previewTip: "“Rehearse” plays the last ten seconds and the full recording with sound. Your real countdown settings will be preserved.",
    accuracy: "Select the city to change time zones. The countdown uses your device clock. Turn on automatic time in your system settings for the best accuracy.",
    credit: "Video and audio recorded on 1 January 2025 by"
  }
};
const cities = [
  ["local"], ["Europe/Kaliningrad","Калининград","Kaliningrad"], ["Europe/Moscow","Москва","Moscow"],
  ["Europe/Samara","Самара","Samara"], ["Asia/Yekaterinburg","Екатеринбург","Yekaterinburg"],
  ["Asia/Omsk","Омск","Omsk"], ["Asia/Novosibirsk","Новосибирск","Novosibirsk"],
  ["Asia/Irkutsk","Иркутск","Irkutsk"], ["Asia/Yakutsk","Якутск","Yakutsk"],
  ["Asia/Vladivostok","Владивосток","Vladivostok"], ["Asia/Magadan","Магадан","Magadan"],
  ["Asia/Kamchatka","Камчатка","Kamchatka"],
  ["America/Los_Angeles","Лос-Анджелес","Los Angeles"], ["America/New_York","Нью-Йорк","New York"],
  ["Europe/Lisbon","Лиссабон","Lisbon"], ["Europe/London","Лондон","London"],
  ["Europe/Berlin","Берлин","Berlin"], ["Europe/Belgrade","Белград","Belgrade"],
  ["Asia/Nicosia","Лимассол","Limassol"], ["Asia/Jerusalem","Тель-Авив","Tel Aviv"],
  ["Europe/Istanbul","Стамбул","Istanbul"], ["Asia/Tbilisi","Тбилиси","Tbilisi"],
  ["Asia/Yerevan","Ереван","Yerevan"], ["Asia/Dubai","Дубай","Dubai"],
  ["Asia/Almaty","Алматы","Almaty"], ["Asia/Bangkok","Пхукет","Phuket"],
  ["Asia/Makassar","Бали","Bali"]
];

function getPref(key, fallback) {
  try { return localStorage.getItem("kuranty-" + key) || fallback; }
  catch { return fallback; }
}
function remember(key, value) {
  try { localStorage.setItem("kuranty-" + key, value); } catch { /* Private browsing */ }
}
const zoneName = id => id === "local" ? Intl.DateTimeFormat().resolvedOptions().timeZone : id;
let language = getPref("language", "ru") === "en" ? "en" : "ru";
let copy = strings[language];
let city = cities.find(c => c[0] === getPref("zone", "local")) || cities[0];
let clock = new NewYearClock(zoneName(city[0]));
let stage, rehearsal = null, skipped = null;
let enabled = false, currentSound = false;
let noticeTimer;
function notify(message) {
  clearTimeout(noticeTimer);
  $("notice").textContent = message;
  $("notice").hidden = false;
  noticeTimer = setTimeout(() => $("notice").hidden = true, 3300);
}
function label(button, text) {
  button.title = text;
  button.setAttribute("aria-label", text);
}
function icon(button, name) {
  button.querySelector("use").setAttribute("href", "#" + name);
}
function cityName(c) {
  return c[0] === "local" ? copy.local : c[language === "ru" ? 1 : 2];
}
function translate() {
  root.lang = language;
  $("offline").textContent = $("offline").dataset[language] || "";
  copy = strings[language];
  document.title = language === "ru" ? "Куранты онлайн: бой курантов в ваш Новый год 2027" : "Kuranty — New Year countdown";
  document.querySelectorAll("[data-copy]").forEach(el => el.textContent = copy[el.dataset.copy]);
  fields.forEach(field => delete field.dataset.lang);
  document.querySelectorAll(".dismiss").forEach(el => label(el, copy.close));
  $("language").lang = language === "ru" ? "en" : "ru";
  $("language").textContent = $("language").lang.toUpperCase();
  label($("language"), language === "ru" ? "English" : "Русский");
  $("city").textContent = cityName(city);
  $("location").title = copy.zoneTitle;
  film.setAttribute("aria-label", copy.film);
  label($("snow"), $("snow").getAttribute("aria-pressed") === "true" ? copy.snowOff : copy.snowOn);
  fullScreenLabel();
  stage = null;
  paint();
}
$("language").onclick = () => {
  language = language === "ru" ? "en" : "ru";
  remember("language", language);
  translate();
};
function showZones() {
  const list = $("zoneList");
  list.replaceChildren();
  for (const c of cities) {
    const button = document.createElement("button");
    const zone = zoneName(c[0]);
    const utc = new Intl.DateTimeFormat("en", {timeZone: zone, timeZoneName: "longOffset"})
      .formatToParts(new Date()).find(p => p.type === "timeZoneName").value.replace("GMT","UTC");
    button.setAttribute("aria-pressed", c === city);
    button.innerHTML = '<svg aria-hidden="true"><use href="#check"/></svg><span></span><small></small>';
    button.querySelector("span").textContent = cityName(c);
    button.querySelector("small").textContent = utc;
    button.onclick = () => {
      stopPlayback();
      city = c;
      clock = new NewYearClock(zone);
      remember("zone", c[0]);
      skipped = null;
      $("zones").close();
      translate();
    };
    list.append(button);
  }
  $("zones").showModal();
  list.querySelector('[aria-pressed="true"]').focus();
}
$("location").onclick = showZones;
$("about").onclick = () => $("details").showModal();
document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelector(".dismiss").onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
});

function fullScreenLabel() {
  const full = document.fullscreenElement || document.webkitFullscreenElement;
  label($("fullscreen"), full ? copy.shrink : copy.expand);
  icon($("fullscreen"), full ? "shrink" : "expand");
}
document.addEventListener("fullscreenchange", fullScreenLabel);
document.addEventListener("webkitfullscreenchange", fullScreenLabel);
$("fullscreen").hidden = !(root.requestFullscreen || root.webkitRequestFullscreen);
$("fullscreen").onclick = async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    if (document.fullscreenElement || document.webkitFullscreenElement) keepAwake();
    else releaseIfIdle();
  } catch { notify(copy.noFull); }
};
let wakeLock;
function releaseIfIdle() {
  if (!currentSound && !document.fullscreenElement && !document.webkitFullscreenElement) {
    wakeLock?.release().catch(() => {});
  }
}
document.addEventListener("fullscreenchange", releaseIfIdle);
async function keepAwake() {
  if (wakeLock && !wakeLock.released || document.hidden || !navigator.wakeLock) return;
  try { wakeLock = await navigator.wakeLock.request("screen"); } catch { /* Optional on supported displays */ }
}
// The first chime attacks 295 ms into the decoded audio. The video starts
// 22 ms before its soundtrack. Schedule sound independently of video decoding.
const lead = 0.295, videoLead = lead + 0.022;
const anthem = $("anthem");
anthem.checked = getPref("anthem","no") === "yes";
let anthemBuffer, anthemLoading;
function loadAnthem() {
  if (!anthem.checked || !audioContext || anthemLoading) return;
  anthemLoading = Promise.resolve().then(() => {
    const bytes = Uint8Array.from(atob(window.anthemMP3), c => c.charCodeAt(0));
    return audioContext.decodeAudioData(bytes.buffer);
  }).then(buffer => { anthemBuffer = buffer; }).catch(() => {
    anthemLoading = null;
    anthem.checked = false;
    notify(language === "ru" ? "Не удалось загрузить гимн" : "Could not load the anthem");
  });
}
anthem.onchange = () => {
  remember("anthem", anthem.checked ? "yes" : "no");
  loadAnthem();
  paint();
};
let audioContext, decoding, track, playing, sample, scheduledAt, scheduledTarget;
let filmTarget, lastVideoCheck = 0, videoFailed = Boolean(film.error);
function silence() {
  playing?.stop();
  sample?.stop();
  playing = sample = scheduledTarget = null;
}
function stopPlayback() {
  silence();
  film.pause();
  filmTarget = null;
}
function prepareAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; }
  catch { /* Continue with the default audio session. */ }
  audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
  const ready = audioContext.resume();
  if (!decoding) {
    // Inline MP3 bytes keep a double-clicked, file:// copy usable offline.
    const mp3 = Uint8Array.from(atob(window.kurantyMP3), ch => ch.charCodeAt(0));
    decoding = audioContext.decodeAudioData(mp3.buffer).then(buffer => { track = buffer; });
  }
  return Promise.all([decoding, ready]);
}
function testStrike() {
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  gain.gain.setValueAtTime(.42, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + 1.65);
  gain.connect(audioContext.destination);
  sample = audioContext.createBufferSource();
  sample.buffer = track;
  sample.connect(gain);
  sample.onended = () => gain.disconnect();
  sample.start(now, 21.12, 1.7);
}
function soundControls() {
  $("sound").querySelector("span").textContent = currentSound ? copy.on : copy.enable;
  $("movieSound").querySelector("span").textContent = copy.enable;
  for (const button of [$("sound"), $("movieSound")]) {
    button.setAttribute("aria-pressed", currentSound);
    button.title = currentSound ? copy.disable : copy.enable;
  }
  label($("movieSound"), currentSound ? copy.disable : copy.enable);
  icon($("sound"), currentSound ? "check" : "volume");
  revealControls();
}
async function setSound(on, test) {
  currentSound = on;
  if (!rehearsal) enabled = on;
  soundControls();
  if (!on) { silence(); releaseIfIdle(); return; }
  keepAwake();
  try {
    await prepareAudio();
    loadAnthem();
    if (currentSound && test && !rehearsal && clock.read(Date.now()).target - Date.now() > 2500) {
      testStrike();
      notify(copy.ready);
    }
    paint();
  } catch {
    decoding = null;
    currentSound = false;
    releaseIfIdle();
    if (!rehearsal) enabled = false;
    soundControls();
    notify(copy.noSound);
  }
}
$("sound").onclick = $("movieSound").onclick = () => setSound(!currentSound, true);

// Attack times in the decoded track. On a portrait screen each of the
// twelve stars below the picture lights as the corresponding bell sounds.
const strikes = [21.20,24.99,28.54,32.10,35.63,39.07,42.48,45.90,49.33,52.80,56.29,59.70];
const markers = strikes.map(() => {
  const marker = document.createElement("span");
  marker.innerHTML = '<svg><use href="#spark"/></svg>';
  $("strikes").append(marker);
  return marker;
});
function syncMedia(delta, target, now) {
  const elapsed = -delta / 1000;
  const music = stage === "anthem";
  const buffer = music ? anthemBuffer : track;
  if (buffer && currentSound && audioContext.state === "running") {
    const when = audioContext.currentTime - elapsed + (music ? 62.34 : -lead) - (audioContext.outputLatency || 0);
    // Re-anchor if sleep or a system time correction moved the clock.
    if (target !== scheduledTarget || Math.abs(when - scheduledAt) > .18) {
      silence();
      scheduledTarget = target;
      scheduledAt = when;
      const offset = Math.max(0, audioContext.currentTime - when);
      if (offset < buffer.duration) {
        playing = audioContext.createBufferSource();
        playing.buffer = buffer;
        playing.connect(audioContext.destination);
        playing.start(Math.max(when, audioContext.currentTime), offset);
      }
    }
  }
  if (music || elapsed < -videoLead || videoFailed) return;
  markers.forEach((star, i) => star.classList.toggle("lit", elapsed + lead >= strikes[i]));
  const position = elapsed + videoLead;
  if (filmTarget !== target) {
    filmTarget = target;
    lastVideoCheck = now;
    film.muted = true;
    if (Math.abs(film.currentTime - position) > .05) film.currentTime = position;
    film.play().catch(error => {
      if (error.name !== "AbortError" && filmTarget === target) failVideo();
    });
  } else if (now - lastVideoCheck > 500) {
    lastVideoCheck = now;
    if (film.paused && !film.ended && !document.hidden) film.play().catch(failVideo);
    if (!film.seeking && Math.abs(film.currentTime - position) > .22) film.currentTime = position;
  }
}
function failVideo() {
  videoFailed = true;
  if (filmTarget) notify(copy.noVideo);
  filmTarget = null;
  stage = null;
}
film.addEventListener("error", failVideo);

function startRehearsal() {
  const now = Date.now();
  const live = clock.read(now);
  if (live.target > now && live.target - now <= 300000) return;
  stopPlayback();
  rehearsal = {target: now + (stage === "greeting" ? 0 : 10000), year: live.year, startedBeforeMidnight: live.target > now};
  stage = null;
  setSound(true, false);
  paint();
  $("leave").focus({preventScroll:true});
}
function finishRehearsal() {
  stopPlayback();
  rehearsal = null;
  currentSound = enabled;
  releaseIfIdle();
  stage = null;
  paint();
}
$("rehearse").onclick = startRehearsal;
$("leave").onclick = () => {
  if (rehearsal) finishRehearsal();
  else {
    skipped = clock.read(Date.now()).target;
    stopPlayback();
    paint();
  }
};
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && rehearsal && !document.querySelector("dialog[open]")) finishRehearsal();
});

const fields = ["days", "hours", "minutes", "seconds"].map($);
const plural = new Intl.PluralRules("ru");
const russianUnits = [
  {one:"день",few:"дня",many:"дней"}, {one:"час",few:"часа",many:"часов"},
  {one:"минута",few:"минуты",many:"минут"}, {one:"секунда",few:"секунды",many:"секунд"}
];
function unitLabel(n, i) {
  if (language === "ru") return russianUnits[i][plural.select(n)];
  const unit = ["day","hour","minute","second"][i];
  return n === 1 ? unit : unit + "s";
}
function updateDigits(delta) {
  const values = countdown(delta);
  if (stage === "last") values[3] = String(+values[3]);
  values.forEach((value,i) => {
    const field = fields[i];
    if (field.dataset.value === value && field.dataset.lang === language) return;
    field.dataset.lang = language;
    field.nextElementSibling.textContent = unitLabel(+value,i);
    field.dataset.value = value;
    field.replaceChildren(...Array.from(value, digit => {
      const el = document.createElement("b");
      el.textContent = digit;
      return el;
    }));
    field.parentElement.classList.toggle("three", value.length === 3);
  });
}
let fadeTimer;
function revealControls() {
  clearTimeout(fadeTimer);
  root.classList.remove("cinema");
  if (stage === "film" && currentSound && !videoFailed) {
    fadeTimer = setTimeout(() => root.classList.add("cinema"), 2800);
  }
}
for (const event of ["pointermove","pointerdown","keydown"]) {
  document.addEventListener(event, () => {
    if (stage === "film") revealControls();
  }, {passive:true});
}

function changeStage(next) {
  const movie = next === "film";
  const music = next === "anthem";
  const greeting = next === "greeting" || music;
  const showLeave = Boolean(rehearsal) || movie || music;
  if (movie || next === "last") {
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    $("notice").hidden = true;
  }
  if (movie && videoFailed) notify(copy.noVideo);
  if (greeting || next === "countdown" && (filmTarget || scheduledTarget)) stopPlayback();
  stage = next;
  root.dataset.stage = music || (movie && videoFailed) ? "greeting" : stage;
  const heading = language === "en" && (next === "final" || next === "last") ? "Until midnight" : copy.title;
  $("title").textContent = greeting || (movie && videoFailed) ? copy.happy : heading;
  $("leave").hidden = !showLeave;
  $("leave").querySelector("span").textContent = rehearsal ? copy.leave : copy.skip;
  label($("leave"), rehearsal ? copy.leave : copy.skip);
  $("location").hidden = showLeave;
  $("language").hidden = movie;
  $("movieSound").hidden = !movie;
  $("sound").hidden = (greeting && !music) || movie;
  $("wish").hidden = stage !== "last";
  const hideActions = movie || next === "final" || next === "last";
  $("share").hidden = hideActions;
  $("remind").hidden = hideActions || (greeting && !rehearsal) || clock.read(Date.now()).year !== 2027;
  $("rehearse").hidden = movie || music;
  $("rehearse").querySelector("span").textContent = greeting ? copy.replay : copy.preview;
  soundControls();
}

function paint() {
  const now = Date.now();
  const live = clock.read(now);
  // A forgotten preview must never cover the actual New Year.
  if (rehearsal && live.target - now <= 300000 && rehearsal.startedBeforeMidnight) {
    stopPlayback();
    rehearsal = null;
    currentSound = enabled;
    releaseIfIdle();
    stage = null;
  }
  const {target, year} = rehearsal || live;
  const delta = target - now;
  const next = stageAt(delta, !rehearsal && target === skipped, anthem.checked);
  if (stage !== next) changeStage(next);
  if ($("year").textContent !== String(year)) $("filmYear").textContent = $("year").textContent = year;
  if ($("clock").textContent !== live.time) $("clock").textContent = live.time;
  if (next !== "film" && next !== "anthem" && next !== "greeting") updateDigits(delta);
  if (delta <= 12000 && next !== "greeting") syncMedia(delta, target, now);
}
function tick() {
  paint();
  const now = Date.now();
  const delta = (rehearsal || clock.read(now)).target - now;
  // Re-read the clock at displayed second boundaries. Around the cut, also
  // align the first video frame to the next screen refresh.
  if (delta > -600 && delta < 1300 && !document.hidden) requestAnimationFrame(tick);
  else setTimeout(tick, delta > 0 ? Math.min(500, delta % 1000 + 1) : 150);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    if (currentSound || document.fullscreenElement || document.webkitFullscreenElement) keepAwake();
    if (currentSound && audioContext?.state === "suspended") audioContext.resume().catch(() => notify(copy.noSound));
    paint();
  }
});
$("remind").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
  action: "TEMPLATE", text: "Куранты: открыть kuranty.party и включить звук",
  dates: "20261231T235000/20270101T001000", details: "https://kuranty.party/"});
$("share").onclick = async () => {
  const celebrating = !rehearsal && (stage === "greeting" || stage === "anthem");
  const text = celebrating ? copy.relayText.replace("2027", clock.read(Date.now()).year) : copy.shareText;
  const url = "https://kuranty.party/";
  try {
    if (navigator.share) await navigator.share({text, url});
    else {
      await navigator.clipboard.writeText(text + " " + url);
      notify(copy.copied);
    }
  } catch (error) {
    if (error.name !== "AbortError") notify(url);
  }
};

translate();
tick();

// Keep a complete local movie for seeking even if the network drops mid-show.
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  const status = $("offline");
  function report(ru, en) {
    status.hidden = false;
    status.dataset.ru = ru;
    status.dataset.en = en;
    status.textContent = status.dataset[language];
  }
  let busy = false;
  async function prepareOffline() {
    if (busy) return;
    const december = new Date().getMonth() === 11 || clock.parts(Date.now()).month === 12;
    if (!december && !navigator.serviceWorker.controller) return;
    busy = true;
    report("Сохраняем для просмотра без интернета…", "Saving for offline playback…");
    try {
      if (december && !navigator.serviceWorker.controller) {
        const reg = await navigator.serviceWorker.register("sw.js");
        const worker = reg.installing;
        if (worker) await new Promise((resolve, reject) => {
          worker.onstatechange = () => {
            if (worker.state === "redundant") reject();
            if (worker.state === "activated") resolve();
          };
        });
      }
      await navigator.serviceWorker.ready;
      const movie = await caches.match("assets/kuranty.mp4");
      if (!movie) throw new Error("Missing offline video");
      const blob = await movie.blob();
      if (!filmTarget && Math.abs(clock.read(Date.now()).target - Date.now()) > 3000) {
        film.src = URL.createObjectURL(blob);
        videoFailed = false;
      }
      report("Готово к просмотру без интернета", "Ready for offline playback");
    } catch {
      busy = false;
      report("Для просмотра нужен интернет", "Internet connection required for playback");
    }
  }
  window.addEventListener("online", prepareOffline);
  setInterval(prepareOffline, 60000);
  prepareOffline();
}
