"use strict";

class TvShow {
  constructor(canvas, report) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.audio = new Audio();
    this.report = report;
    this.sheets = {};
    this.lastFrame = -1;
    this.attempt = 0;
  }

  sheet(index) {
    if (index >= 11) return;
    if (!this.sheets[index]) {
      const image = new Image();
      this.sheets[index] = image;
      image.src = mediaBase + "tv/frames-" + String(index).padStart(2, "0") + ".jpg";
    }
    return this.sheets[index];
  }

  draw(elapsed) {
    if (!this.context) return;
    const frame = Math.min(249, Math.floor((elapsed + .317) * 4));
    if (frame === this.lastFrame) return;
    const index = Math.floor(frame / 24);
    const image = this.sheet(index);
    if (frame % 24 >= 12) this.sheet(index + 1);
    if (!image.complete || !image.naturalWidth) return;
    const cell = frame % 24;
    const width = this.canvas.width;
    const height = this.canvas.height;
    this.context.drawImage(image, (cell % 6) * width, Math.floor(cell / 6) * height,
      width, height, 0, 0, width, height);
    this.lastFrame = frame;
    delete this.sheets[index - 2];
  }

  stop() {
    this.attempt++;
    clearTimeout(this.timeout);
    this.target = null;
    this.blocked = false;
    this.audio.pause();
  }

  reset() {
    this.stop();
    this.lastFrame = -1;
    if (this.context) this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.sheet(0);
  }

  testSound() {
    this.stop();
    this.play(mediaBase + "test-strike.mp3", 0, () => this.report("testReady"),
      () => this.report("testFailed"));
  }

  startSound(target, position, withAnthem, format) {
    this.target = target;
    this.blocked = false;
    const name = withAnthem ? "show-with-anthem" : "show";
    this.play(mediaBase + "tv/" + name + "." + format, position, () => this.report("playing"), error => {
      if (format === "mp3" && error.name !== "NotAllowedError") {
        this.startSound(target, Math.max(0, 10 + (Date.now() - target) / 1000), withAnthem, "m4a");
      } else {
        this.blocked = true;
        this.report("blocked");
      }
    });
  }

  play(path, position, onPlaying, onFailure) {
    const audio = this.audio;
    const attempt = ++this.attempt;
    audio.muted = false;
    function seek() {
      if (position === 0) return;
      for (let i = 0; i < audio.seekable.length; i++) {
        if (audio.seekable.start(i) <= position && position < audio.seekable.end(i)) {
          audio.currentTime = position;
          break;
        }
      }
    }
    const fail = error => {
      if (this.attempt !== attempt || error.name === "AbortError") return;
      this.attempt++;
      clearTimeout(this.timeout);
      audio.pause();
      onFailure(error);
    };
    const watch = () => {
      if (this.attempt !== attempt) return;
      clearTimeout(this.timeout);
      this.timeout = setTimeout(() => fail(new Error("TV audio stalled")), 7000);
    };
    audio.onloadedmetadata = seek;
    audio.onprogress = () => {
      if (audio.paused && position > 0) seek();
    };
    audio.onerror = () => fail(audio.error || new Error("TV audio error"));
    audio.onplaying = () => {
      if (this.attempt !== attempt) return;
      clearTimeout(this.timeout);
      onPlaying();
    };
    audio.onwaiting = watch;
    audio.src = path;
    watch();
    try {
      const result = audio.play();
      if (result && result.catch) result.catch(fail);
    } catch (error) {
      fail(error);
    }
  }
}
