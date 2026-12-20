# SnapCardsAI

Adult language-learning flashcards. This file is the visual source for My Sets, Deck Detail, and Practice.

`design-system/snapcardsai/MASTER.md` is an earlier generator experiment. It is not this system.

The app stays on React and Tailwind. Scoring stays `knew`, `guessed`, and `missed`. These colors do not change what is stored.

## Color

The look follows uiarc.dev, like the landing page: light grey page, white cards, near-black actions. There is no coloured brand accent. Blue `mark` is only for tappable words in a text. Mint, amber, and rose are only for the three ratings.

| Token | Hex | Use |
|---|---|---|
| `page` | `#F7F7F7` | Screen background. Neutral light grey. |
| `card` | `#FFFFFF` | Rows, study card, header chips. |
| `ink` | `#262931` | Titles, the prompt, the translation. |
| `muted` | `#5B626D` | Supporting sentences. |
| `subtle` | `#6B7079` | Meta, labels, counts. |
| `line` | `#ECECEC` | Card and button borders. |
| `track` | `#ECECEC` | Progress track. |
| `accent` | `#16171A` | Primary button, progress fill, text buttons. |
| `accent-pressed` | `#2C2D31` | Primary button while pressed. |
| `on-accent` | `#FFFFFF` | Label on the primary button. |
| `mark` | `#2F5FD0` | Tappable and selected words in a text. |
| `mark-bg` | `#DCE7FC` | Hover behind a tappable word. |

White on `#16171A` is the primary button pair. `#16171A` on white is the text-button pair.

### Knew, mint

| State | Background | Border | Text |
|---|---|---|---|
| Rest | `#ECFDF5` | `#6EE7B7` | `#047857` |
| Pressed | `#D1FAE5` | `#34D399` | `#065F46` |
| Selected | `#A7F3D0` | `#059669` | `#064E3B` |

### Guessed, amber

| State | Background | Border | Text |
|---|---|---|---|
| Rest | `#FFFBEB` | `#FCD34D` | `#B45309` |
| Pressed | `#FEF3C7` | `#F59E0B` | `#92400E` |
| Selected | `#FDE68A` | `#D97706` | `#78350F` |

### Missed, rose

| State | Background | Border | Text |
|---|---|---|---|
| Rest | `#FFF1F2` | `#FECDD3` | `#BE123C` |
| Pressed | `#FFE4E6` | `#FB7185` | `#9F1239` |
| Selected | `#FECDD3` | `#E11D48` | `#881337` |

Selected is the state after the tap, until the next card. Pressed is only while the finger is down. A selected rating uses a 2px border. Rest and pressed use 1px.

## Typography

Geist for titles and the study prompt, at weight 400 with tight tracking. Inter for everything else. Both load from Google Fonts in `src/index.css`.

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `headline` | 40 / 46, Geist | 400 | Study prompt and translation. Wraps as one phrase. Tracking -0.04em. |
| `title` | 24 / 30, Geist | 400 | Screen and dialog title. Tracking -0.035em. |
| `row` | 16 / 22 | 600 | Deck name, card word |
| `body` | 15 / 22 | 400 | Examples, descriptions |
| `meta` | 13 / 18 | 400 | Language, counts, the German word under a translation |
| `label` | 12 / 16 | 600 | Example labels |

## Spacing

4, 8, 12, 16, 24, 32, 48.

Phone screens use 16px padding. Desktop pages use 32px padding and a content width of 720px for lists. Practice content stays 480px wide on desktop so the sentence measure stays short.

Gaps: 8px between rows and between rating buttons, 12px inside a row, 16px between a card and its actions, 24px between page regions.

## Radius, border, elevation

| Token | Value | Use |
|---|---|---|
| `radius-control` | 14px | All buttons, rating buttons, chips, fields |
| `radius-card` | 20px | Deck rows, study card, page panels |
| `radius-pill` | 999px | Progress fill, avatar |
| `border` | 1px solid `line` | Cards and secondary buttons |
| `border-strong` | 2px solid | Selected rating only |

Elevation is the white card on `page`. No drop shadow. A 1px `line` border keeps the edge when the card is on white, as in a desktop list on a tinted page.

## Patterns

### Page header

Title uses `title` and `ink`. An optional line under it uses `meta` and `muted`. The trailing slot is one primary button.

Tokens: `page` behind the header, no card around it. Padding is the screen padding. On desktop the primary button sits in the trailing slot. On a phone it can move under the title and become full width.

### Deck row

A `card` surface, `radius-card`, `border`, padding 16px, min-height 72px. The whole row is the control.

First line: `row` + `ink`. Second line: `meta` + `subtle`, the language and the card count. Under that, the progress bar, with no percent text.

My Sets and Deck Detail use this same row. My Sets shows the deck. Deck Detail shows a card: word, translation, then one example in `body` + `muted` if it needs another line.

### Study card

A `card` surface, `radius-card`, `border`, padding 24px. On a 390px screen the front is at least 240px tall, inside a 220–260px range. That height is a minimum. A long word or phrase wraps inside the padding and makes the front taller. The German prompt is one phrase, `headline` + `ink`, centered across and down the front.

Show answer is 16px below the card, not inside it.

The card flips on its vertical axis at the front’s current height. The translation and both example sentences are measured before the turn starts. As soon as the back comes into view, that answer is shown and the height animates from the front’s measured height to the answer’s measured height in 200ms, ease-out, with the top edge fixed. The text is uncovered as the card grows. The translation is `headline` + `ink`, centered. The German word under it is `meta` + `subtle`. Both examples are left-aligned: a `label` in `subtle`, then `body`. The German example uses `ink`. The English example uses `muted`. Nothing in the card is clipped once the height animation ends.

Knew, Guessed, and Missed replace Show answer when that height animation finishes, in the same 48px row. If reduced motion is requested, the full answer and the ratings appear at once, with no flip and no height animation.

### Buttons

Primary: fill `accent`, label `on-accent`, height 48px, padding 0 24px, `radius-control`, weight 600. Pressed fill is `accent-pressed`. One primary per screen. Phone: full width under the study card. Desktop: the header trailing slot, or a 480px-wide button under Practice.

Secondary: `card` fill, `border`, `ink` label, height 44px, `radius-control`. Used for Back and other quiet controls that are still buttons.

Text action: no fill, no border, `accent` label, height 44px. Used for Add card, Generate, and Add from text. On a phone they sit in a row under the primary button and wrap. On desktop they sit on one line under the header.

Rating: height 48px, `radius-control`, equal columns, gap 8px. Rest, pressed, and selected use the mint, amber, and rose tables. Labels are Knew, Guessed, and Missed. They replace Show answer after the reveal. They are not on screen before it.

### Progress bar

One caption and one bar. Track height 4px, `radius-pill`, fill `track`. The filled part uses `accent`.

On a deck row the bar sits under the meta line and has no caption. In Practice the caption is one line: the deck name in `title` + `ink`, and the card position in `meta` + `subtle`, such as “1 of 6”. No reviewed count. No percent.

## Screens

My Sets. Header “My Sets” and a “New deck” primary button. Then deck rows. The first tap on a row opens that deck.

Deck Detail. Header “Payments”, a Back text action, and “German · 6 cards”. Practice is the primary button. Add card, Generate, and Add from text are text actions. Cards are deck rows.

Practice. The progress line is “Payments” and “1 of 6”, then the bar. The front card shows “die Zahlung” and Show answer sits under it. The card flips at that starting height. When the turn finishes, the card eases open over 200ms and Knew, Guessed, and Missed replace Show answer in the same row. Reduced motion shows the full answer and the ratings immediately.

Phone width for the three screens is 390px. The same Practice card is also checked at 320px, with the prompt and Show answer visible together and the revealed text readable in full. Desktop keeps the same components: lists grow to 720px, Practice stays a 480px column on `page`.

## Tailwind

Add these under `theme.extend` when the system is applied. Leave the existing color names in place until a screen is migrated.

```js
colors: {
  page: "#F7F7F7",
  card: "#FFFFFF",
  ink: "#262931",
  muted: "#5B626D",
  subtle: "#6B7079",
  line: "#ECECEC",
  track: "#ECECEC",
  accent: "#16171A",
  "accent-pressed": "#2C2D31",
  "on-accent": "#FFFFFF",
  mark: "#2F5FD0",
  "mark-bg": "#DCE7FC",
  knew: "#047857",
  "knew-bg": "#ECFDF5",
  "knew-pressed": "#D1FAE5",
  "knew-selected": "#A7F3D0",
  guessed: "#B45309",
  "guessed-bg": "#FFFBEB",
  "guessed-pressed": "#FEF3C7",
  "guessed-selected": "#FDE68A",
  missed: "#BE123C",
  "missed-bg": "#FFF1F2",
  "missed-pressed": "#FFE4E6",
  "missed-selected": "#FECDD3",
},
borderRadius: {
  control: "14px",
  card: "20px",
},
```

Rating borders use the state tables above. They are few enough to keep on the component rather than as extra theme keys.

## Motion

Page changes use the transitions-ds "Page side-by-side" recipe: 250ms, `cubic-bezier(0.22, 1, 0.36, 1)`, 8px slide and 3px blur. A deeper screen comes in from the right; going back, it comes in from the left. Tokens are in `src/styles/motion-tokens.css`, the page CSS in `src/styles/page-transitions.css`, and navigation goes through `useTransitionNavigate` in `src/lib/pageTransition.js`. Under reduced motion it stays a plain 250ms cross-fade with no slide or blur.
