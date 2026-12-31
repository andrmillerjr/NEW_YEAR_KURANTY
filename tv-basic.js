"use strict";

(function () {
  // Some Russian providers cut kuranty.party connections off after about 25 KB
  // (Cloudflare throttling), so pictures and sound come from the public copy of
  // the repository on jsDelivr. The second host is used if the first one fails.
  const mediaVersion = "/gh/andrmillerjr/NEW_YEAR_KURANTY@f0b3b527800dd4de72776299cc597069e8f175b7/assets/";
  const mediaHosts = ["https://cdn.jsdelivr.net", "https://fastly.jsdelivr.net"];
  let mediaHost = 0;
  const media = path => mediaHosts[mediaHost] + mediaVersion + path;
  const get = id => document.getElementById(id);
  const audio = get("audio");
  const format = get("format");
  const zone = get("zone");
  const anthem = get("anthem");
  const sound = get("sound");
  const labels = {
    ru: {
      local: "Моё время", zone: "Часовой пояс", title: "До Нового года", happy: "С Новым годом!",
      enable: "Включить звук", mute: "Выключить звук", rehearse: "Репетиция", leave: "Выйти из репетиции",
      anthem: "Гимн после курантов", format: "Формат звука",
      openVideo: "Открыть видео", usb: "USB с компьютера", desktop: "Версия для ПК",
      play: "Нажмите ▶ на аудиоплеере.", failed: "Не удалось запустить звук. Выберите другой формат и нажмите ▶."
    },
    en: {
      local: "My Time", zone: "Time zone", title: "Countdown to", happy: "Happy New Year!",
      enable: "Enable sound", mute: "Mute", rehearse: "Rehearse", leave: "Exit rehearsal",
      anthem: "Anthem after the chimes", format: "Audio format",
      openVideo: "Open video", usb: "USB from a computer", desktop: "Desktop site",
      play: "Press Play on the audio player.", failed: "Could not start audio. Choose another format and press Play."
    }
  };
  function pref(key, fallback) {
    try { return localStorage.getItem("kuranty-" + key) || fallback; }
    catch (error) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem("kuranty-" + key, value); }
    catch (error) { /* Settings are optional. */ }
  }
  let language = pref("language", "ru") === "en" ? "en" : "ru";
  let text = labels[language];
  let clock;
  let picture = get("picture");
  let pendingFrame = null;
  let shownFrame = -1;
  let rehearsalTarget = null;
  let audioTarget = null;
  let audioAttempt = 0;
  let audioKind = "test";
  let audioHasAnthem = false;
  let soundOn = false;
  let rehearsalWait = 0;
  anthem.checked = pref("anthem", "no") === "yes";
  format.value = pref("tv-format", "wav") === "mp3" ? "mp3" : "wav";

  function updateVideoLink() {
    get("openVideo").href = media(anthem.checked ? "tv-basic/usb-with-anthem.mp4" : "kuranty-tv-show.mp4");
  }

  function translate() {
    text = labels[language];
    document.documentElement.lang = language;
    get("language").textContent = language === "ru" ? "EN" : "RU";
    zone.setAttribute("aria-label", text.zone);
    Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), node => {
      node.textContent = text[node.getAttribute("data-copy")];
    });
    const savedZone = zone.value || pref("zone", "local");
    zone.textContent = "";
    cities.forEach(city => {
      const option = document.createElement("option");
      option.value = city[0];
      option.textContent = city[0] === "local" ? text.local : city[language === "ru" ? 1 : 2];
      zone.appendChild(option);
    });
    zone.value = savedZone;
    if (!zone.value) zone.value = "local";
    setupClock();
  }
  function setupClock() {
    const selected = zone.value === "local" ? undefined : zone.value;
    try { clock = new NewYearClock(selected); }
    catch (error) {
      zone.value = "local";
      clock = new NewYearClock();
    }
  }

  function mediaPath(kind, withAnthem) {
    if (kind === "test") return media(format.value === "wav" ? "tv-basic/test.wav" : "test-strike.mp3");
    const name = withAnthem ? "show-with-anthem" : "show";
    return media(format.value === "wav" ? "tv-basic/" + name + ".wav" : "tv/" + name + ".mp3");
  }
  function setMedia(kind, withAnthem, offset, play, retry) {
    // The show may already be loading since the last minute. Keep that copy.
    const prepared = play && offset < 1 && kind === "show" && audioKind === "show" && audioHasAnthem === withAnthem &&
      audio.paused && !audio.error && audio.currentTime < .1 && audio.getAttribute("src") === mediaPath(kind, withAnthem);
    const attempt = ++audioAttempt;
    audioKind = kind;
    audioHasAnthem = withAnthem;
    audio.muted = false;
    function seek() {
      for (let i = 0; offset > .15 && i < audio.seekable.length; i++) {
        if (audio.seekable.start(i) <= offset && offset < audio.seekable.end(i)) {
          audio.currentTime = offset;
          break;
        }
      }
    }
    audio.onloadedmetadata = seek;
    const failed = error => {
      if (attempt !== audioAttempt || error.name === "AbortError") return;
      audioAttempt++;
      if (retry && error.name !== "NotAllowedError" && format.value === "wav") {
        format.value = "mp3";
        mediaHost = 1;
        const due = kind === "test" || activeTarget(Date.now()) - Date.now() <= 10000;
        setMedia(kind, withAnthem, offset, play || soundOn && due, false);
      } else {
        rehearsalWait = 0;
        get("status").textContent = error.name === "NotAllowedError" ? text.play : text.failed;
      }
    };
    audio.onerror = () => failed(audio.error || new Error("Audio failed"));
    if (!prepared) audio.setAttribute("src", mediaPath(kind, withAnthem));
    if (!play) return;
    try {
      const request = audio.play();
      if (request && request.catch) request.catch(failed);
    } catch (error) { failed(error); }
  }
  function setSound(on) {
    soundOn = on;
    sound.setAttribute("aria-pressed", String(on));
    sound.textContent = on ? text.mute : text.enable;
    audio.muted = !on;
  }
  audio.onplay = () => setSound(true);
  audio.onplaying = () => {
    get("status").textContent = "";
    // Start the rehearsal countdown together with its sound.
    if (rehearsalWait && audioKind === "show") {
      rehearsalWait = 0;
      rehearsalTarget = audioTarget = Date.now() + 10000 - audio.currentTime * 1000;
    }
  };

  function loadFrame(index) {
    const image = new Image();
    image.alt = picture.alt;
    image.id = "picture";
    const entry = { index, image, failed: false };
    image.onerror = () => { entry.failed = true; mediaHost = 1; };
    image.src = media("tv-basic/frame-" + twoDigits(index) + ".jpg");
    pendingFrame = entry;
  }
  function showFrame(elapsed) {
    const desired = Math.min(61, Math.floor(elapsed));
    if (pendingFrame && pendingFrame.index <= desired && pendingFrame.image.complete && pendingFrame.image.naturalWidth) {
      picture.parentNode.replaceChild(pendingFrame.image, picture);
      picture = pendingFrame.image;
      shownFrame = pendingFrame.index;
      pendingFrame = null;
    }
    if (!pendingFrame || pendingFrame.failed && pendingFrame.index !== desired) {
      if (desired !== shownFrame) loadFrame(desired);
      else if (desired < 61) loadFrame(desired + 1);
    }
  }
  function showSkyline() {
    if (shownFrame >= 0) picture.src = media("tv-basic/skyline.jpg");
    shownFrame = -1;
    pendingFrame = null;
  }

  function activeTarget(now) { return rehearsalTarget || clock.read(now).target; }

  sound.onclick = () => {
    if (soundOn) {
      setSound(false);
      return;
    }
    setSound(true);
    const remaining = activeTarget(Date.now()) - Date.now();
    if (remaining > 10000) setMedia("test", false, 0, true, true);
    else if (audioKind === "show" && audio.paused) {
      setMedia("show", audioHasAnthem, Math.max(0, 10 - remaining / 1000), true, true);
    }
    update();
  };
  get("rehearse").onclick = () => {
    if (rehearsalTarget !== null) {
      rehearsalTarget = null;
      rehearsalWait = 0;
      audioAttempt++;
      audio.pause();
      setSound(false);
      audioTarget = null;
      setMedia("test", false, 0, false, false);
      showSkyline();
    } else {
      rehearsalTarget = Date.now() + 10000;
      rehearsalWait = Date.now() + 6000;
      audioTarget = rehearsalTarget;
      setSound(true);
      loadFrame(0);
      setMedia("show", anthem.checked, 0, true, true);
    }
    update();
  };
  zone.onchange = () => {
    save("zone", zone.value);
    setupClock();
    update();
  };
  anthem.onchange = () => {
    save("anthem", anthem.checked ? "yes" : "no");
    updateVideoLink();
  };
  format.onchange = () => {
    save("tv-format", format.value);
    const position = audioKind === "show" ? Math.max(0, 10 + (Date.now() - activeTarget(Date.now())) / 1000) : 0;
    const due = audioKind === "test" || activeTarget(Date.now()) - Date.now() <= 10000;
    setMedia(audioKind, audioHasAnthem, position, soundOn && due, false);
  };
  get("language").onclick = () => {
    language = language === "ru" ? "en" : "ru";
    save("language", language);
    translate();
    update();
  };

  // Writing the same text again would still make the browser redraw it.
  function show(id, value) {
    const node = get(id);
    if (node.textContent !== String(value)) node.textContent = value;
  }
  function update() {
    const now = Date.now();
    if (rehearsalWait > now) rehearsalTarget = audioTarget = now + 10000;
    const live = clock.read(now);
    const target = rehearsalTarget || live.target;
    const delta = target - now;
    const elapsed = -delta / 1000;
    const stage = stageAt(delta, false, anthem.checked);
    const finished = stage === "greeting" || stage === "anthem";
    const inShow = delta <= 10000 && !finished;
    const view = finished ? "greeting" : stage;
    if (document.documentElement.dataset.stage !== view) document.documentElement.dataset.stage = view;
    show("clock", live.time);
    show("year", live.year);
    show("heading", stage === "film" || finished ? text.happy : text.title);
    const values = countdown(delta);
    show("digits", stage === "last" ? String(Number(values[3])) :
      (stage === "final" ? values.slice(2) : values).join(" : "));
    show("sound", soundOn ? text.mute : text.enable);
    show("rehearse", rehearsalTarget === null ? text.rehearse : text.leave);
    get("rehearse").disabled = rehearsalTarget === null && delta > 0 && delta <= 300000;
    anthem.disabled = inShow;
    if (inShow && audioTarget !== target) {
      audioTarget = target;
      setMedia("show", anthem.checked, Math.max(0, elapsed + 10), soundOn, true);
    }
    // Load the show during the last minute, not in the middle of the countdown.
    if (rehearsalTarget === null && delta <= 60000 && delta > 12000 && audioKind !== "show" && audio.paused) {
      audio.preload = "auto";
      setMedia("show", anthem.checked, 0, false, true);
    }
    if (delta <= 60000 && delta > 0 && !pendingFrame) loadFrame(0);
    if (stage === "film") showFrame(elapsed);
  }
  translate();
  updateVideoLink();
  setMedia("test", false, 0, false, true);
  update();
  setInterval(update, 200);
}());
