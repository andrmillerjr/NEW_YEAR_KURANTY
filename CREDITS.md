# Kuranty

## Recording

The recording is [Kremlin Clock chimes in 2025.webm](https://commons.wikimedia.org/wiki/File:Kremlin_Clock_chimes_in_2025.webm) from [www.kremlin.ru](https://www.kremlin.ru/), credited to the Press and Information Office of the President of the Russian Federation. It was recorded on 1 January 2025 and is available under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

The Wikimedia Commons extract shows the Spasskaya Tower and contains the opening melody and all twelve hour strikes. The site uses the video re-encoded to H.264 in `assets/kuranty.mp4`. The soundtrack in `assets/chimes.js` is a base64-encoded MP3 with a level adjustment and a short fade at the end. Separate tracks allow the browser to schedule the bell audio independently of video decoding. The portrait layout crops the sides and adds a greeting and indicators. No endorsement is implied.

The lightweight TV edition uses JPEG frames sampled from the same footage at four frames per second. Its audio files combine original countdown beeps with the same chimes and, when selected, the credited anthem recording. The MP4 and WebM compatibility editions use the same footage and audio at 960×540.

The basic TV page uses individual 256×144 JPEGs sampled once per second from the same footage, with a mono PCM WAV edition of the same countdown, chimes, and optional anthem.

The first note marks midnight. See the [bell-ringer's explanation in RBC](https://www.rbc.ru/rbcfreenews/5fe0475e9a794762dea3ba8f).

## Fonts

[Prata](https://github.com/cyrealtype/Prata) and [Manrope](https://github.com/googlefonts/Manrope) are included under the SIL Open Font License 1.1. The Latin and Cyrillic WOFF2 subsets come from Fontsource. The license texts are in `assets/fonts`.

## Artwork

The background in `assets/moscow.jpg` is a JPEG conversion of the original illustration generated with the built-in ImageGen tool in `assets/moscow.webp`. It depicts an imagined winter skyline. The actual clock footage plays at midnight.

### Image prompt

Use case: illustration-story. Asset: widescreen full-bleed illustrated backdrop for a Russian New Year's Eve countdown website. Create the ARTWORK ONLY, no UI, lettering, titles or typography. Landscape 16:9 horizontal, high-resolution 2560x1440.
A magical winter night panorama of Moscow seen from high up among snow-covered rooftops. Luxurious nostalgic illustrated New Year greeting card, hand-painted gouache and finely textured screen print, glorious rich colors, sophisticated vintage travel-poster shapes with exquisite fine hand-painted details. No border.
Asymmetrical composition is critical: reserve the whole LEFT 60% from the top through the first 75% of height for uninterrupted quiet very deep midnight Prussian NAVY BLUE night sky, speckled with just a few tiny snow dots and delicate tiny warm gold four point stars. It's dark with subtle painterly texture, not flat black. All architecture is confined to the RIGHT or very bottom.
On the RIGHT at x=79% one magnificent large close-up of Moscow's Spasskaya clock tower fills the right third rising up out of the bottom edge. Full tip visible with an unmistakable luminous faceted ruby red five-pointed star at y=12%, intricate steep dark emerald green tent roof and ornate white arches picked out in warm light, rich vermilion red brick, snowy ledges, a prominent large perfectly round black clock face with glowing warm golden Roman numerals and two elegant gold hands pointing almost straight UP at 11:59. The clock face should be the main focal point, viewed nearly straight on and centered around x=79%, y=61%. Make the tower a bold, beautiful, sharply rendered iconic architectural portrait. Behind and to its left near the lower right, the colorful onion domes of St Basil's Cathedral peeking out of snow at x=61%, subtle snowy city skyline receding with atmospheric depth. Distant hints of delicate fine golden firework trails on the far right behind the tower. No moon.
Across the bottom 16% a charming layered old town with snow-covered dark blue roofs and glowing little amber windows, amber holiday garlands and luminous snow in the distance. A few dark snow-covered evergreen boughs and warm tiny fairy lights enter from the extreme bottom left corner only. The top and center-left are spacious, very dark, uncluttered negative space. Soft haze of turquoise light toward the low horizon. Intimate, festive, cozy, enchanted, evocative childhood winter magic. A restrained, cohesive palette of saturated blue, teal, deep dark navy, icy blue snow, touches of red, glowing warm honey gold light. No people, no writing or numbers except Roman numerals on clock, no signs, no watermark, no frame.

## Optional anthem

[Russian Anthem Instrumental](https://commons.wikimedia.org/wiki/File:Russian_Anthem_Instrumental.ogg), music by A. Alexandrov, performed by the Presidential Orchestra in 2001. Source [www.kremlin.ru](http://flag.kremlin.ru/gimn/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Converted to MP3 at 3 dB lower gain and embedded in `assets/anthem.js`. The standalone MP3 contains the same audio for native playback. This is separate from the clock footage.
