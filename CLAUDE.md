# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Vite dev server (HMR)
npm run build        # Production build → dist/
npm run preview      # Preview production build

# Content generator (requires ANTHROPIC_API_KEY)
npm run generate -- --theme 霞が関 --floor 2
node tools/generate-content.mjs --theme 赤坂 --floor 3 --out src/generated/akasaka.js
node tools/generate-content.mjs --theme 六本木 --dry-run   # API不要で動作確認
```

## Architecture

### Game (`src/NagatachoRPG.jsx`)

Single-file React component. All game logic, data, sprites, and UI live here — no external CSS, no routing, no state library.

**State machine:** `title` → `explore` → `battle` → `explore` (loop) → `ending` or `gameover`

**Two data shapes drive everything:**

```js
// MAPS[n] — one entry per floor
{ name, rate, enemies: [key, ...], grid: ["###...", ...] }

// ENEMIES[key] — flat lookup dict
{ name, glyph, hp, atk, def, exp, gold, sp: { name, mult, p }, boss? }
```

**Grid tile alphabet:**
| Char | Meaning |
|------|---------|
| `#` | Wall (impassable) |
| `.` | Floor |
| `S` | Player start (exactly 1) |
| `>` | Exit to next floor |
| `h` `t` | House / Tree (impassable decoration) |
| `f` | Flower (passable decoration) |
| `H` | Rest spot (full HP/MP restore) |
| `I` | Item chest |
| `Y` | Ghost NPC (one-time story event) |
| `B` | Boss tile (final floor only) |

**Combat formula:** `dmg = max(1, round((atk × mult − def/2) × rnd(0.85, 1.15)))`

**Pixel sprites (`SPR`):** Each sprite is a 16×16 array of single-char color keys mapped via `PALETTE`. The `Px` component renders them to a `<canvas>`.

**SKILLS** unlock by level (`sk.lv <= g.lv`). Skills have either `mult` (damage multiplier) or `guard: true` (next hit halved).

### Content Generator (`tools/generate-content.mjs`)

Node.js ES module CLI. Calls `claude-sonnet-4-6` with a structured system prompt embedding the full schema, then parses the JSON response and emits either a JS module (default) or raw JSON.

`validateAndFix()` normalises grid row lengths and auto-inserts `S` if missing. The generated JS module includes copy-paste instructions for merging into `NagatachoRPG.jsx`.

## Adding Content

**New floor manually:** append to `MAPS`, add enemy keys to the `enemies` array, extend `ENEMIES` dict. The `>` tile on the previous floor must point to `MAPS[n].grid` where `findStart` can locate `S`.

**Via generator:** run `npm run generate`, then paste `GENERATED_MAP` into `MAPS` and spread `GENERATED_ENEMIES` into `ENEMIES`. Story event strings go into the corresponding `pushLog(...)` calls in the `move` callback.

**New skill:** append to `SKILLS` with a unique `id`, set `lv` to the unlock level. Either set `mult` (damage skill) or `guard: true` (defensive skill) — not both.
