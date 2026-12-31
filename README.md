<div align="center">

<h2>Riichi Mahjong Hand Diagrams and Score Calculator</h2>
<h3>麻雀の牌図作成・点数計算 ／ 麻將牌譜圖與點數計算平台</h3>

🔗 [mahjong.chingru.com](https://mahjong.chingru.com/) 🔗

![pnpm](https://img.shields.io/badge/pnpm-v12-F69220?style=flat-square&logo=pnpm&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-v26-339933?style=flat-square&logo=nodedotjs&logoColor=white)
[![License: OFL 1.1 (Font) / MIT (Code)](https://img.shields.io/badge/License-OFL_1.1_(Font)_/_MIT_(Code)-yellow.svg)](./LICENSE-FONT)

![TypeScript](https://img.shields.io/badge/TypeScript-7-blue?style=flat-square&logo=typescript)
![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)
![TanStack Router](https://img.shields.io/badge/TanStack_Router-1-black?style=flat-square&logo=tanstack)

![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?style=flat-square&logo=tailwind-css)
[![Rutopio UI](https://img.shields.io/badge/Rutopio_UI-2-000000?style=flat-square)](https://github.com/rutopio/ui)

Hosted on ![Cloudflare Pages](https://img.shields.io/badge/Cloudflare%20Pages-F38020?logo=cloudflarepages&logoColor=fff&style=flat-square)

![The generator: notation and tile keyboard on the left, the drawn hand and its points on the right](assets/screenshot.png)

[[Notation (en)]](#notation) ・ [[表記法 (ja)]](#表記法) ・ [[表記方式 (zh)]](#表記方式)

</div>

Write a riichi mahjong hand as short text, such as `444m222s7z 44z-4z 99m-9m 7z`.
The site draws it as tiles and works out what it scores. It runs in the
browser, needs no account, and comes in 12 languages.

It began as an OpenType font. [The fonts](#fonts) are still part of the project,
next to the generator, the score calculator and the [Image API](#image-api).

## Features

- **Draw hands**: type the notation, press the tile keyboard, or start from an
  example of each yaku. Drag tiles and melds to rearrange them.
- **Calculate points**: see the yaku, han, fu and who pays what, for four or
  three players. See [Points](#points).
- **Draw freely**: free mode, on larger screens, checks nothing, for diagrams
  that are not a complete hand.
- **Save and share**: download PNG or SVG in four proportions, with a white,
  colored or transparent background and, if you like, the points. A link opens
  the same hand with the same conditions.
- **Embed**: the [Image API](#image-api) turns a URL into a tile image.
- **Type tiles anywhere**: three [OpenType fonts](#fonts) to install or embed.

| Page | What it has |
| --- | --- |
| [Generator](https://mahjong.chingru.com/en) | Diagrams and points |
| [Image API](https://mahjong.chingru.com/en/api) | Parameters and examples |
| [Font](https://mahjong.chingru.com/en/font) | Downloads, colors and CSS |
| [Mudazumo](https://mahjong.chingru.com/en/mudazumo) | The outlandish hands of the manga *Mudazumo Naki Kaikaku* and their points |

## Points

A complete hand has 14 tiles, a quad counting as three. Write the concealed
tiles first, then the melds, then the winning tile, with a space between them.
Select another tile in the preview to win on that one instead.

- **Conditions**: tsumo or ron, dealer, round and seat wind, riichi, ippatsu and
  other situational yaku, dora and ura-dora indicators, honba and riichi sticks.
- **Scoring**:
  - Standard, with mangan and the other limits.
  - Aotenjou, without a limit. A yakuman counts as 13 han.
  - Koizumi, after the manga: aotenjou with any number of copies of a tile.
- **House rules**: open tanyao, rounding up to mangan, counted yakuman, double
  yakuman and the fu of a double-wind pair. Three players also have tsumo loss.
  The browser remembers them.

`src/lib/score-hand.ts` reads a hand out of the notation and `src/lib/score.ts`
scores it. `tests/score.test.mjs` has hands with known results.

## Notation

1. Man (**M**anzu): `1m` to `9m`
2. Pin (**P**inzu): `1p` to `9p`
3. Sou (**S**ouzu): `1s` to `9s`
4. Zi (**Z**ihai): `1z` to `7z` (winds, then dragons)
   - `1z`: East (Higashi)
   - `2z`: South (Minami)
   - `3z`: West (Nishi)
   - `4z`: North (Kita)
   - `5z`: White (Haku)
   - `6z`: Green (Hatsu)
   - `7z`: Red (Chun)
5. Dice: `1.` to `6.`
6. Aka-dora (red five): add an asterisk (`*`) after the tile, for example `5p*`, `5s*`, `5m*`.
7. Fuuro (open meld): add a minus sign (`-`) after the called tile, for example `3m3m3m-`, `4s5s-6s`.
   - Chi (sequence): `4s5s-6s`
   - Pon (triplet): `3m3m3m-`
   - Dai-minkan (open quad): `6m6m6m-6m`
8. Ka-kan (added quad): add an equals sign (`=`) after the added tile, for example `3m3m3m-3m=`.
9. An-kan (closed quad): use `0p`, `0s`, `0m`, `0z` for the face-down tiles. To keep what a face-down tile is, add an exclamation mark (`!`) after it instead, for example `1z!1z1z1z!`.
10. Gaps: a space is half a tile wide and separates the hand, the melds and the winning tile. An underscore (`_`) is a whole tile wide, for where something needs to stand out.
11. Tiles of one suit can share the letter: `123m` is the same as `1m2m3m`.

Together: `444m222s7z 44z-4z 99m-9m 7z`

## 表記法

1. 萬子（マンズ）：`1m`~`9m`
2. 筒子（ピンズ）：`1p`~`9p`
3. 索子（ソーズ）：`1s`~`9s`
4. 字牌（ジハイ）：`1z`~`7z`（風牌 - 三元牌順）
   - `1z`：東
   - `2z`：南
   - `3z`：西
   - `4z`：北
   - `5z`：白
   - `6z`：発
   - `7z`：中
5. サイコロ：`1.`~`6.`
6. 赤ドラ：後ろに星マーク（`*`）を付ける。例：`5p*`, `5s*`, `5m*` .
7. 副露（フーロ）：後ろにマイナスマーク（`-`）を付ける。例：
   - 吃（チー）：`4s5s-6s`
   - 碰（ポン）：`3m3m3m-`
   - 大明槓（ダイミンカン）：`6m6m6m-6m`
8. 加槓（カカン）：後ろにイコールマーク（`=`）を付ける。例：`3m3m3m-3m=`.
9. 暗槓（アンカン）：`0p`, `0s`, `0m`, `0z` 牌を裏返し表記。どの牌かを残す場合は後ろに感嘆符（`!`）を付ける。例：`1z!1z1z1z!`.
10. 間隔：半角スペースは牌半分の幅で、手牌・副露・和了牌を区切る。アンダースコア（`_`）は牌 1 枚分の幅で、特に区別したいときに使う。
11. 同じ種類の牌は文字をまとめられる。`123m` は `1m2m3m` と同じ。

例：`444m222s7z 44z-4z 99m-9m 7z`

## 表記方式

1. 萬子：`1m`~`9m`
2. 筒子：`1p`~`9p`
3. 索子：`1s`~`9s`
4. 字牌：`1z`~`7z`（按照風牌 - 三元牌順）
   - `1z`：東
   - `2z`：南
   - `3z`：西
   - `4z`：北
   - `5z`：白
   - `6z`：発
   - `7z`：中
5. 骰子：`1.`~`6.`
6. 赤寶牌：在表記牌的後面加上星號（`*`）。例：`5p*`, `5s*`, `5m*` .
7. 副露：在表記牌的後面加上減號（`-`）。例：
   - 吃：`4s5s-6s`
   - 碰：`3m3m3m-`
   - 大明槓：`6m6m6m-6m`
8. 加槓：在表記牌的後面加上等號（`=`）。例：`3m3m3m-3m=`.
9. 暗槓：使用 `0p`, `0s`, `0m`, `0z` 表示翻過來的牌。若要保留是哪一張牌，改在牌的後面加上驚嘆號（`!`）。例：`1z!1z1z1z!`.
10. 間隔：空格是半張牌寬，用來分開手牌、副露與和了牌。底線（`_`）是一整張牌寬，只在需要特別區分時使用。
11. 同一種花色可以合併書寫，`123m` 等同於 `1m2m3m`。

範例：`444m222s7z 44z-4z 99m-9m 7z`

## Image API

Add a tile string to the URL path to generate an embeddable image. The response
is SVG by default; use `format=png` or `format=jpg` for raster output, or end
the tile string with an extension, as in `/img/1m2m3m.png`. The tile path is
required (up to 512 characters). The query parameters fall back to their
defaults when omitted. `HEAD` requests, `ETag` revalidation and cross-origin
reads (CORS) are supported.
SVG keeps the selected canvas's intrinsic dimensions. PNG and JPG preserve its
proportions and are scaled down only when they exceed 4 million pixels. The
`story`, `square`, and `wide` raster sizes remain 1080×1920, 1080×1080, and
1440×1080.

```
https://mahjong.chingru.com/img/<tile>?theme=color&color=AA7942&size=default
```

| Parameter | Location | Type            | Default  | Description                                                                  |
| --------- | -------- | --------------- | -------- | ---------------------------------------------------------------------------- |
| `tile`    | path     | `string`        | required | Tile string (same [notation](#notation)). `_` for a gap; `~` starts a new left-aligned row, for example `1m2m3m~4p5p6p`. |
| `theme`   | query    | `color \| color-dots \| mono` | `color`  | `color-dots` shows red-five markers; `mono` is monochrome. |
| `color`   | query    | `string` (hex)  | `AA7942` | Main tile color, six-digit hex without `#`. Applies to both color themes. |
| `size`    | query    | `default \| story \| square \| wide` | `default` | Canvas aspect ratio; `default` matches the diagram’s natural size (same as **Default** in the save dialog). |
| `w`       | query    | integer (px)    | natural size | Output width, 16 to 4096; the height follows. |
| `format`  | query    | `svg \| png \| jpg` | `svg` | PNG and JPG use the selected canvas layout, capped at 4 million pixels. |
| `bg`      | query    | `string` (hex)  | none     | Background, six-digit hex without `#`. Omitted: transparent for SVG and PNG, white for JPG. |

For example:

```md
![Mahjong tile diagram: 7m7m7m2p3p4p8p8p8p4s5s6s8s_8s](https://mahjong.chingru.com/img/7m7m7m2p3p4p8p8p8p4s5s6s8s_8s)
```

![Mahjong tile diagram: 7m7m7m2p3p4p8p8p8p4s5s6s8s_8s](https://mahjong.chingru.com/img/7m7m7m2p3p4p8p8p8p4s5s6s8s_8s)



Tip: take any share URL from the app and swap `?tile=` for the `/img/` path to
get the matching image. Both URLs use `~` for a new row. See the
[API documentation and examples](https://mahjong.chingru.com/en/api).

## Fonts

![Mahjong Font banner](assets/banner.png)

Riichi-Mahjong comes in color, color with red-five markers, and monochrome.

Download them from the [font page](https://mahjong.chingru.com/en/font) or from [Releases](https://github.com/rutopio/mahjong-font/releases).

Suits can be grouped: `123m` draws the same tiles as `1m2m3m`. The tiles are
required ligatures (`rlig`), so they stay tiles with letter spacing or with
optional ligatures turned off.

The two color fonts hold the tile colors of the site's color picker as palettes
0 to 10, in the same order. Palette 0 is the default. In CSS:

```css
@font-palette-values --blue-tiles {
  font-family: "Riichi-Mahjong-Colorful";
  base-palette: 1;
}

.tiles {
  font-family: "Riichi-Mahjong-Colorful";
  font-palette: --blue-tiles;
}
```

## Development

Use Node.js 26.13.0 (`nvm use`) and pnpm 12.31.0, as pinned in
`.nvmrc` and `package.json`. Install with `pnpm install --frozen-lockfile`.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Vite development server. |
| `pnpm build` | Run `check`, create the production output in `dist/`, then write the HTML of every localized page (`scripts/prerender.mjs`). |
| `pnpm format` | Format code, organize imports and apply safe Biome lint fixes. |
| `pnpm check` | Check formatting, lint rules, types for the browser and Pages Functions, and the repository conventions (`scripts/verify-repository-conventions.mjs`). |
| `pnpm test` | Run the Node test suite. |
| `pnpm preview` | Serve the existing production build locally. |
| `pnpm preview:cf` | Build and run the local Cloudflare Pages runtime with Functions support. |

`pnpm format` applies safe fixes. Resolve any remaining errors before running
`pnpm check` again. Use `pnpm outdated`, `pnpm update`, and `pnpm audit` to
maintain dependencies.

Use `pnpm preview:cf` when testing server routes; `pnpm preview` serves the
static build only.

`pnpm-workspace.yaml` records dependency overrides and the security advisories
they address. Remove an override once `pnpm audit` stays clean without it.

### Tile data and fonts

The app renders tiles as inline SVG. This avoids blank image downloads on iOS
and displays font palette colors consistently across browsers.
The glyph data is extracted ahead of time from the Riichi-Mahjong woff2 fonts
into `src/data/tiles-data.json`, which the web app and the Image API both read.
Vite splits it into one download per theme and tile orientation
(`scripts/tiles-parts-plugin.ts`).

- Tile glyph data: extract ligatures, SVG paths, bounds and the COLR/CPAL
  palette from `fonts/woff2/*.woff2` into `src/data/tiles-data.json`.
  Requires Python with [fontTools](https://github.com/fonttools/fonttools).
  Re-run after changing the source fonts:

  ```
  pip install -r scripts/requirements-fonts.txt
  python3 scripts/extract-tiles.py
  ```

- Web fonts: Inter, Paper Mono and the Noto Sans subsets for Chinese and
  Japanese are served from `public/fonts/` and declared in `src/styles/`.
  `python scripts/optimize-fonts.py` rebuilds them.

- Sounds: [Tonette](https://github.com/maybepratikk/tonette) makes them as they
  play, without audio files. `src/components/layout/app-sounds.tsx` holds the
  site's own changes; `data-sound` on an element or `play()` names a sound. In
  development, the button at the bottom right opens a panel to tune them.

- Font features: features, palettes and the version are defined in `fonts/Riichi-Mahjong.glyphs`.
  `python scripts/build-font-features.py` compiles them into the built fonts when
  no outline has changed (it needs `scripts/requirements-fonts.txt`).

### Site files

Static files served from `public/` for crawlers and agents:

- [`robots.txt`](public/robots.txt): keeps crawlers off `/og` and `/img/`, but lets the
  link previews of X and Facebook read `/og`; points to the sitemap.
- [`sitemap.xml`](public/sitemap.xml): lists the page routes across all locales, with hreflang alternates.
- [`llms.txt`](public/llms.txt): project and Image API overview for LLMs,
  following the [llms.txt](https://llmstxt.org/) convention.

## License

The source code is licensed under the [MIT License](./LICENSE).

The font files are licensed under the [SIL Open Font License, Version 1.1](./LICENSE-FONT).

## Acknowledgments

- [I.Mahjong - @SyaoranHinata](https://github.com/SyaoranHinata/I.Mahjong/tree/main)
- [Gutenberg Labo](http://gutenberg.osdn.jp)
- [Inconsolata - Google Fonts](https://fonts.google.com/specimen/Inconsolata)
- [Riichi.Wiki](https://riichi.wiki/)
