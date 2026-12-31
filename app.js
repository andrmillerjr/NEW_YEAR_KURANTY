"use strict";

const $ = id => document.getElementById(id);
const root = document.documentElement;
const film = $("film");
const tvBrowser = /smart[- ]?tv|tizen|hbbtv|web[o0]s|netcast|viera|googletv|aft[a-z]+\b/i.test(navigator.userAgent);
const tv = tvBrowser && new URLSearchParams(location.search).get("desktop") !== "1";
// The desktop page on a TV: same design, fewer effects for its slow processor.
root.classList.toggle("lite", tvBrowser);
root.classList.toggle("tv", tv);
const AudioEngine = window.AudioContext || window.webkitAudioContext;
// Media sits next to this script. The published page loads the script from
// jsDelivr, because some Russian providers cut kuranty.party off after 25 KB.
const mediaBase = new URL("assets/", document.currentScript.src).href;
// jsDelivr refuses files over 20 MB, so only a local copy plays the large movie.
const remoteMedia = new URL(mediaBase).origin !== location.origin && location.protocol !== "file:";
const tvMovie = mediaBase + "kuranty-tv-show.mp4";
const desktopMovie = remoteMedia ? tvMovie : mediaBase + "kuranty.mp4";
const tvWebMovie = mediaBase + "kuranty-tv-show.webm";
let nativeSound = tv || !AudioEngine;
let filmPath = nativeSound ? tvMovie : desktopMovie;
if (!tv) film.src = filmPath;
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
    noSound: "Не удалось запустить звук. Нажмите ещё раз.", noVideo: "Не удалось загрузить видео.",
    noFull: "В этом браузере полноэкранный режим недоступен.", ready: "Звук включён. Куранты прозвучат в полночь.",
    startMovie: "Запустить видео", loadingVideo: "Загружаем видео…", snowOn: "Включить снег", snowOff: "Остановить снег", local: "Моё время",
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
    noSound: "Unable to start sound. Tap to try again.", noVideo: "Could not load the video.",
    noFull: "Full screen is unavailable in this browser.", ready: "Sound is on. The bells will play at midnight.",
    startMovie: "Start video", loadingVideo: "Loading video…", snowOn: "Start snow", snowOff: "Stop snow", local: "My time",
    intro: "At 23:55 the final five minutes begin. The opening chime marks midnight, followed by twelve deep strikes. Just the Spasskaya Tower and its bells.",
    soundTip: "Select “Enable sound” ahead of time. You’ll hear one test strike. Check the volume and keep this page on screen.",
    previewTip: "“Rehearse” plays the last ten seconds and the full recording with sound. Your real countdown settings will be preserved.",
    accuracy: "Select the city to change time zones. The countdown uses your device clock. Turn on automatic time in your system settings for the best accuracy.",
    credit: "Video and audio recorded on 1 January 2025 by"
  }
};

function getPref(key, fallback) {
  try { return localStorage.getItem("kuranty-" + key) || fallback; }
  catch (error) { return fallback; }
}
function remember(key, value) {
  try { localStorage.setItem("kuranty-" + key, value); } catch (error) { /* Private browsing */ }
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
  const use = button.querySelector("use");
  use.setAttribute("href", "#" + name);
  use.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", "#" + name);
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
  $("tvFootage").setAttribute("aria-label", copy.film);
  $("startMovie").querySelector("span").textContent = tv ? copy.enable : copy.startMovie;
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
  list.textContent = "";
  for (const c of cities) {
    const button = document.createElement("button");
    const zone = zoneName(c[0]);
    let zoneFormat;
    try {
      zoneFormat = new Intl.DateTimeFormat("en", {timeZone: zone, timeZoneName: "longOffset"});
    } catch (error) {
      zoneFormat = new Intl.DateTimeFormat("en", {timeZone: zone, timeZoneName: "short"});
    }
    const utc = zoneFormat.formatToParts(new Date()).find(p => p.type === "timeZoneName").value.replace("GMT", "UTC");
    button.setAttribute("aria-pressed", c === city);
    button.innerHTML = '<svg aria-hidden="true"><use href="#check" xlink:href="#check"/></svg><span></span><small></small>';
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
    list.appendChild(button);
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
  } catch (error) { notify(copy.noFull); }
};
let wakeLock;
function releaseIfIdle() {
  if (!currentSound && !document.fullscreenElement && !document.webkitFullscreenElement) {
    if (wakeLock && !wakeLock.released) wakeLock.release().catch(() => {});
  }
}
document.addEventListener("fullscreenchange", releaseIfIdle);
async function keepAwake() {
  if (wakeLock && !wakeLock.released || document.hidden || !navigator.wakeLock) return;
  try { wakeLock = await navigator.wakeLock.request("screen"); } catch (error) { /* Optional on supported displays */ }
}
// The first chime attacks 295 ms into the decoded audio. The video starts
// 22 ms before its soundtrack. Schedule sound independently of video decoding.
const lead = 0.295, videoLead = lead + 0.022;
const tvVideoLead = 10;
const soundScripts = {};
function loadSoundData(name, variable) {
  if (window[variable]) return Promise.resolve(window[variable]);
  if (soundScripts[name]) return soundScripts[name];
  soundScripts[name] = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = mediaBase + name + ".js";
    script.onload = () => window[variable] ? resolve(window[variable]) : reject(new Error("Missing audio data"));
    script.onerror = () => reject(new Error("Could not load audio data"));
    document.head.appendChild(script);
  }).catch(error => {
    delete soundScripts[name];
    throw error;
  });
  return soundScripts[name];
}
// Unpacking the base64 scripts freezes slow devices for seconds. Use the MP3
// itself where fetch works; the scripts remain for pages opened from a folder.
const soundBytes = {};
function loadSound(name, variable) {
  if (!soundBytes[name]) {
    const unpack = () => loadSoundData(name, variable).then(data => Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer);
    soundBytes[name] = location.protocol === "file:" || typeof fetch !== "function" ? unpack() :
      fetch(mediaBase + name + ".mp3").then(response => {
        if (!response.ok) throw new Error("Could not load audio");
        return response.arrayBuffer();
      }).catch(unpack);
    soundBytes[name].catch(() => { delete soundBytes[name]; });
  }
  // Decoding detaches the buffer, so hand it over once.
  const bytes = soundBytes[name];
  return { take() { delete soundBytes[name]; return bytes; } };
}
if (!nativeSound) loadSound("chimes", "kurantyMP3");
const anthem = $("anthem");
anthem.checked = getPref("anthem","no") === "yes";
if (anthem.checked && !nativeSound) loadSound("anthem", "anthemMP3");
let anthemBuffer, anthemLoading;
function loadAnthem() {
  if (!anthem.checked || nativeSound || !audioContext || anthemLoading) return;
  anthemLoading = loadSound("anthem", "anthemMP3").take().then(decodeAudio).then(buffer => { anthemBuffer = buffer; }).catch(() => {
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
let filmTarget, lastVideoCheck = 0, videoFailed = false, videoBlocked = false;
let filmReady = false, filmStartedAt = 0, localFilm, localFilmLoading;
let countdownToneTarget, countdownToneSecond;
let countdownAudio, countdownAudioTarget, countdownAudioFailed;
let filmAttempt = 0, soundAttempt = 0;
let nativeTrack, nativeKind, nativeAutoAttempt;
const tvShow = tv ? new TvShow($("tvFootage"), result => {
  if (result === "testReady") notify(copy.ready);
  if (result === "testFailed" || result === "blocked") notify(copy.noSound);
  if (result === "blocked" || result === "playing") $("startMovie").hidden = !tvShow.blocked;
}) : null;
if (tvShow) tvShow.sheet(0);

function silence() {
  if (playing) playing.stop();
  if (sample) sample.stop();
  playing = sample = scheduledTarget = null;
}
function stopPlayback() {
  silence();
  stopCountdownAudio();
  if (tvShow) tvShow.reset();
  filmAttempt++;
  film.pause();
  film.muted = true;
  filmTarget = null;
  filmReady = false;
  videoBlocked = false;
  if (nativeTrack) nativeTrack.pause();
  nativeAutoAttempt = null;
}
function decodeAudio(bytes) {
  return new Promise((resolve, reject) => {
    const result = audioContext.decodeAudioData(bytes, resolve, reject);
    if (result && result.then) result.then(resolve, reject);
  });
}
function prepareAudio() {
  if (!audioContext) audioContext = new AudioEngine();
  const ready = audioContext.resume ? audioContext.resume() : undefined;
  if (!decoding) {
    decoding = loadSound("chimes", "kurantyMP3").take().then(decodeAudio).then(buffer => { track = buffer; }, error => {
      decoding = null;
      throw error;
    });
  }
  return Promise.all([decoding, ready]);
}

function playMedia(media, rejected) {
  try {
    const result = media.play();
    if (result && result.catch) result.catch(rejected);
  } catch (error) {
    rejected(error);
  }
}
function selectFilm(path) {
  filmAttempt++;
  film.pause();
  filmTarget = null;
  filmReady = false;
  videoFailed = videoBlocked = false;
  filmPath = path;
  film.src = path;
}
function primeFilm() {
  if (videoFailed || localFilmLoading || filmTarget) return;
  const attempt = ++filmAttempt;
  // Prime the same element during a gesture and pause before the first chime.
  film.muted = !(nativeSound && currentSound);
  if (film.readyState && film.currentTime > .05) film.currentTime = 0;
  function onPlaying() {
    if (attempt !== filmAttempt || filmTarget) return;
    film.pause();
    film.muted = true;
  }
  film.addEventListener("playing", onPlaying, {once:true});
  playMedia(film, () => film.removeEventListener("playing", onPlaying));
}
function playNativeTrack(kind, position) {
  if (!nativeTrack) nativeTrack = new Audio();
  if (nativeKind !== kind) {
    nativeTrack.src = mediaBase + kind + ".mp3";
    nativeKind = kind;
  }
  const attempt = soundAttempt;
  function seek() {
    if (soundAttempt === attempt && nativeKind === kind) nativeTrack.currentTime = position;
  }
  if (position || kind === "test-strike") {
    if (nativeTrack.readyState) seek();
    else nativeTrack.addEventListener("loadedmetadata", seek, {once:true});
  }
  if (kind === "test-strike") {
    nativeTrack.addEventListener("playing", () => {
      if (soundAttempt === attempt && nativeKind === kind) notify(copy.ready);
    }, {once:true});
  }
  playMedia(nativeTrack, error => {
    if (soundAttempt === attempt && error.name !== "AbortError") notify(copy.noSound);
  });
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
  const attempt = ++soundAttempt;
  currentSound = on;
  if (!rehearsal) enabled = on;
  soundControls();
  if (!on) {
    silence();
    stopCountdownAudio();
    if (tvShow) {
      tvShow.stop();
      $("startMovie").hidden = true;
    }
    film.muted = true;
    if (!filmTarget) { filmAttempt++; film.pause(); }
    if (nativeTrack) nativeTrack.pause();
    releaseIfIdle();
    return;
  }
  keepAwake();
  const sampleRequested = test && !rehearsal && clock.read(Date.now()).target - Date.now() > 10000;
  if (tvShow) {
    if (sampleRequested) tvShow.testSound();
    paint();
    return;
  }
  if (rehearsal) playCountdownTone(rehearsal.target - Date.now(), rehearsal.target);
  if (nativeSound) {
    if (sampleRequested) playNativeTrack("test-strike", 0);
    else if (filmTarget) film.muted = false;
    else if (!rehearsal && stage !== "film" && stage !== "anthem") primeFilm();
    paint();
    return;
  }
  if (!filmTarget) primeFilm();
  try {
    await prepareAudio();
    if (attempt !== soundAttempt || !currentSound) return;
    loadAnthem();
    if (sampleRequested) {
      testStrike();
      notify(copy.ready);
    }
    paint();
  } catch (error) {
    if (attempt !== soundAttempt || !currentSound) return;
    nativeSound = true;
    selectFilm(tvMovie);
    if (sampleRequested) playNativeTrack("test-strike", 0);
    paint();
  }
}
$("sound").onclick = $("movieSound").onclick = () => setSound(!currentSound, true);

// Attack times in the decoded track. On a portrait screen each of the
// twelve stars below the picture lights as the corresponding bell sounds.
const strikes = [21.20,24.99,28.54,32.10,35.63,39.07,42.48,45.90,49.33,52.80,56.29,59.70];
const markers = strikes.map(() => {
  const marker = document.createElement("span");
  marker.innerHTML = '<svg><use href="#spark" xlink:href="#spark"/></svg>';
  $("strikes").appendChild(marker);
  return marker;
});
function stopCountdownAudio() {
  if (countdownAudio) countdownAudio.pause();
  countdownAudioTarget = null;
}

function playCountdownTone(delta, target) {
  if (nativeSound || !currentSound || delta <= 0 || delta > 10000) return;
  if (countdownAudioTarget !== target) {
    countdownAudioTarget = target;
    countdownAudioFailed = false;
    if (!countdownAudio) countdownAudio = new Audio();
    const position = (10000 - delta) / 1000;
    const failed = () => {
      if (countdownAudioTarget === target) countdownAudioFailed = true;
    };
    countdownAudio.onloadedmetadata = () => {
      if (countdownAudioTarget === target && position > .2 && countdownAudio.seekable.length &&
          position < countdownAudio.seekable.end(0)) countdownAudio.currentTime = position;
    };
    countdownAudio.onerror = failed;
    countdownAudio.src = mediaBase + "countdown-beeps.mp3";
    playMedia(countdownAudio, failed);
  }
  if (!countdownAudioFailed || !audioContext || audioContext.state !== "running") return;
  const second = Math.ceil(delta / 1000);
  if (countdownToneTarget === target && countdownToneSecond === second) return;
  countdownToneTarget = target;
  countdownToneSecond = second;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(.16, now + .008);
  gain.gain.setValueAtTime(.16, now + .102);
  gain.gain.linearRampToValueAtTime(0, now + .12);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.onended = () => gain.disconnect();
  oscillator.start(now);
  oscillator.stop(now + .12);
}

function filmLead() {
  return filmPath === tvMovie || filmPath === tvWebMovie ? tvVideoLead : videoLead;
}

function seekFilm(position) {
  if (Math.abs(film.currentTime - position) < .08) return;
  if (position === 0) { film.currentTime = 0; return; }
  for (let i = 0; i < film.seekable.length; i++) {
    if (film.seekable.start(i) <= position && position < film.seekable.end(i)) {
      film.currentTime = position;
      return;
    }
  }
}

function syncMedia(delta, target, now) {
  const elapsed = -delta / 1000;
  if (tvShow) {
    if (stage === "film") tvShow.draw(elapsed);
    if (elapsed >= -10 && currentSound && tvShow.target !== target) {
      tvShow.startSound(target, Math.max(0, 10 + elapsed), anthem.checked, "mp3");
    }
    return;
  }
  const music = stage === "anthem";
  const buffer = music ? anthemBuffer : track;
  if (!nativeSound && buffer && currentSound && audioContext.state === "running") {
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
  if (nativeSound && currentSound && (music || videoFailed || videoBlocked || localFilmLoading && elapsed > 1) && elapsed >= 0) {
    const kind = music ? "anthem" : "chimes";
    const attemptKey = target + ":" + kind + ":" + soundAttempt;
    if (nativeAutoAttempt !== attemptKey) {
      nativeAutoAttempt = attemptKey;
      const position = elapsed + (music ? -62.34 : lead);
      playNativeTrack(kind, position > .75 ? position : 0);
    }
  }
  if (music || elapsed < -filmLead() || videoFailed || videoBlocked || localFilmLoading) return;
  markers.forEach((star, i) => star.classList.toggle("lit", elapsed + lead >= strikes[i]));
  const position = elapsed + filmLead();
  if (filmTarget !== target) startFilm(position, target, now);
  else if (!filmReady && now - filmStartedAt > 4500) failVideo();
  else if (now - lastVideoCheck > 500) {
    lastVideoCheck = now;
    if (filmReady && film.paused && !film.ended && !document.hidden) startFilm(position, target, now);
    else if (film.readyState >= 2 && !film.seeking && Math.abs(film.currentTime - position) > .75) seekFilm(position);
  }
}

function startFilm(position, target, now) {
  const attempt = ++filmAttempt;
  if (nativeTrack && !nativeTrack.paused) nativeTrack.pause();
  filmTarget = target;
  filmStartedAt = now;
  lastVideoCheck = now;
  videoBlocked = false;
  $("startMovie").hidden = true;
  film.muted = !nativeSound || !currentSound;
  function seek() {
    if (attempt === filmAttempt) seekFilm(position < .15 ? 0 : position);
  }
  if (film.readyState) seek();
  else film.addEventListener("loadedmetadata", seek, {once:true});
  playMedia(film, error => {
    if (attempt !== filmAttempt || error.name === "AbortError") return;
    if (error.name === "NotAllowedError") {
      videoBlocked = true;
      stage = null;
      paint();
    } else failVideo();
  });
}

function failVideo() {
  if (filmPath === desktopMovie && desktopMovie !== tvMovie) {
    selectFilm(tvMovie);
    return;
  }
  if (localFilmLoading) return;
  if (filmPath === tvMovie && tv && film.canPlayType('video/webm; codecs="vp9, vorbis"')) {
    selectFilm(tvWebMovie);
    return;
  }
  if (!localFilm && typeof fetch === "function" && typeof URL.createObjectURL === "function" && location.protocol !== "file:") {
    filmAttempt++;
    film.pause();
    filmTarget = null;
    filmReady = false;
    // Load the complete MP4 once when a TV refuses progressive delivery.
    // The local URL lets the decoder seek without an origin byte-range request.
    localFilmLoading = fetch(filmPath).then(response => {
      if (!response.ok) throw new Error("Could not fetch video");
      return response.blob();
    }).then(blob => {
      localFilm = URL.createObjectURL(blob);
      film.src = localFilm;
      videoFailed = videoBlocked = false;
    }).catch(() => {
      videoFailed = true;
    }).then(() => {
      localFilmLoading = null;
      stage = null;
      paint();
    });
    stage = null;
    return;
  }
  videoFailed = true;
  filmTarget = null;
  filmReady = false;
  stage = null;
}
film.addEventListener("error", failVideo);
film.addEventListener("playing", () => {
  if (!filmTarget || filmReady) return;
  filmReady = true;
  stage = null;
  paint();
});
$("startMovie").onclick = () => {
  const now = Date.now();
  const target = (rehearsal || clock.read(now)).target;
  if (tvShow) {
    tvShow.startSound(target, Math.max(0, 10 + (now - target) / 1000), anthem.checked, "mp3");
    $("startMovie").hidden = true;
    return;
  }
  startFilm(Math.max(0, (now - target) / 1000 + filmLead()), target, now);
  stage = null;
  paint();
};

function startRehearsal() {
  const now = Date.now();
  const live = clock.read(now);
  if (live.target > now && live.target - now <= 300000) return;
  stopPlayback();
  if (videoFailed) {
    if (localFilm) URL.revokeObjectURL(localFilm);
    localFilm = null;
    selectFilm(filmPath);
  }
  rehearsal = {target: now + (stage === "greeting" && !tvShow ? 0 : 10000), year: live.year, startedBeforeMidnight: live.target > now};
  stage = null;
  setSound(true, false);
  paint();
  $("leave").focus({preventScroll:true});
}
function finishRehearsal() {
  stopPlayback();
  rehearsal = null;
  soundAttempt++;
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
const plural = Intl.PluralRules ? new Intl.PluralRules("ru") : null;
function russianPlural(n) {
  if (plural) return plural.select(n);
  const last = n % 10, lastTwo = n % 100;
  if (last === 1 && lastTwo !== 11) return "one";
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? "few" : "many";
}
const russianUnits = [
  {one:"день",few:"дня",many:"дней"}, {one:"час",few:"часа",many:"часов"},
  {one:"минута",few:"минуты",many:"минут"}, {one:"секунда",few:"секунды",many:"секунд"}
];
function unitLabel(n, i) {
  if (language === "ru") return russianUnits[i][russianPlural(n)];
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
    field.textContent = "";
    Array.from(value).forEach(digit => {
      const el = document.createElement("b");
      el.textContent = digit;
      field.appendChild(el);
    });
    field.parentElement.classList.toggle("three", value.length === 3);
  });
}
let fadeTimer;
function revealControls() {
  clearTimeout(fadeTimer);
  root.classList.remove("cinema");
  if (stage === "film" && currentSound && filmReady && !videoFailed && !videoBlocked) {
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
  else if (movie && localFilmLoading) notify(copy.loadingVideo);
  if (next === "greeting" || next === "countdown" && (filmTarget || scheduledTarget)) stopPlayback();
  if (music && filmTarget) {
    filmAttempt++;
    film.pause();
    filmTarget = null;
  }
  stage = next;
  const showGreeting = greeting || (movie && !tvShow && (!filmReady || videoFailed || videoBlocked));
  root.dataset.stage = showGreeting ? "greeting" : stage;
  const heading = language === "en" && (next === "final" || next === "last") ? "Until midnight" : copy.title;
  $("title").textContent = showGreeting ? copy.happy : heading;
  $("leave").hidden = !showLeave;
  $("leave").querySelector("span").textContent = rehearsal ? copy.leave : copy.skip;
  label($("leave"), rehearsal ? copy.leave : copy.skip);
  $("location").hidden = showLeave;
  $("language").hidden = movie;
  $("movieSound").hidden = !movie && !(music && nativeSound);
  $("startMovie").hidden = tvShow ? !tvShow.blocked : !(movie || next === "last") || !videoBlocked;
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
    soundAttempt++;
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
  if (delta <= 12000 && next !== "greeting") {
    playCountdownTone(delta, target);
    syncMedia(delta, target, now);
  }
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
    if (currentSound && !nativeSound && audioContext && audioContext.state === "suspended") {
      Promise.resolve(audioContext.resume()).catch(() => notify(copy.noSound));
    }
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
  let rangeSourceReady = false;
  function useCachedMovie() {
    if (tvShow || rangeSourceReady || !navigator.serviceWorker.controller || filmTarget || localFilm || localFilmLoading || rehearsal && !videoFailed) return;
    rangeSourceReady = true;
    filmAttempt++;
    film.src = filmPath + "?cached=1";
    if (videoFailed) stage = null;
    videoFailed = false;
  }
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
      if (!navigator.serviceWorker.controller || navigator.onLine) {
        const reg = await navigator.serviceWorker.register(tv ? "sw.js?tv=1" : "sw.js", {updateViaCache:"none"});
        if (reg.active && !reg.installing) await reg.update().catch(() => {});
        const worker = reg.installing;
        if (worker) await new Promise((resolve, reject) => {
          worker.onstatechange = () => {
            if (worker.state === "redundant") reject();
            if (worker.state === "activated") resolve();
          };
        });
      }
      await navigator.serviceWorker.ready;
      const media = await caches.match(tvShow ? mediaBase + "tv/show.mp3" : filmPath);
      if (!media) throw new Error("Missing offline media");
      useCachedMovie();
      report("Готово к просмотру без интернета", "Ready for offline playback");
    } catch (error) {
      busy = false;
      report("Для просмотра нужен интернет", "Internet connection required for playback");
    }
  }
  window.addEventListener("online", prepareOffline);
  navigator.serviceWorker.addEventListener("controllerchange", prepareOffline);
  setInterval(prepareOffline, 60000);
  prepareOffline();
}
