# Куранты · Kuranty

Open [index.html](index.html) in a browser. Keep the files together. No build, streaming service or internet connection is required. To host it, serve the same folder as a static site with support for MP4 byte ranges.

- The first visit uses Russian and the device’s local time. Select **EN** to switch languages. Select the city to choose your device’s time zone or a Russian or international city.
- Turn on automatic time in your system settings. The site reads the device clock and recalculates how long remains until January 1 in the selected time zone.
- **Включить звук / Enable sound** plays a single test strike and enables the midnight bells. Enable sound again after reloading. Check the volume and keep the tab visible and the device awake. The site requests a screen wake lock on supported browsers.
- **Репетиция / Rehearse** begins ten seconds before a simulated midnight, with sound. Exit to restore the actual countdown and sound setting. Rehearsal automatically ends as the real last five minutes begin.
- At 23:55 the display switches to minutes and seconds. The final ten seconds appear individually. The first chime is scheduled for midnight and the twelve hour strikes follow. The tower recording runs for about 62 seconds. Optionally enable **Гимн после курантов / Anthem after chimes** to play the instrumental anthem over the greeting for 3 minutes and 37 seconds. The choice is saved on this browser. Joining during that time starts at the corresponding point.
- The greeting and replay button remain available until 01:00 on January 1. The next countdown then begins automatically.
- The snowflake toggles snow and fireworks. The expanding corners enter full screen where available. Move the pointer, tap or press a key to bring the controls back during video playback.

The timing depends on the system clock, browser scheduling and sound hardware. Bluetooth and TV audio processing may add a delay. The video is a recording from 2025.

Smart TV browsers open [the TV page](https://kuranty.party/tv.html). It shows one small JPEG at a time for the tower footage and uses the browser's native audio controls. The countdown, chimes, and optional anthem are together in one audio file. Try **WAV** first, or select **MP3** if the TV cannot play it. Use [the USB download page](https://kuranty.party/usb.html) on a computer to save an MP4 to a USB drive.

Open [the fresh entry page](https://kuranty.party/live.html) if a browser still shows an old version. The regular page checks for updates online and can still use the offline copy when disconnected.

Run `node --test test-time.cjs` to check the time calculations. See [credits and licenses](CREDITS.md).
On HTTPS, opening the site in December (device or selected time zone) saves the show for offline use. Check About before disconnecting. Browser storage can be cleared or evicted. Bump the cache version in sw.js with each release and deploy it alongside the assets. Run node test-offline.cjs with Playwright and Chrome installed to simulate a December offline rehearsal.

`npm run build` creates `dist` for kuranty.party. Its pages load scripts, styles and media from jsDelivr, pinned to the current commit, because some Russian providers cut kuranty.party connections off after about 25 KB. Commit and push first, then run `npm run build` and `npm run deploy`.
