# Yasdestek - Design Architecture

Visual direction: **quiet woods**. Cool, misty, unhurried - taken from the landing page's night forest (fog-blue trunks, a cream sky, warm firefly light in the grass). Users arrive grieving; the interface should feel like a still clearing at dusk, never like a productivity dashboard.

Live reference: the landing page at `/` (the forest image with the interactive fireflies). The tokens below are sampled from it.

## 1. Color Tokens

Implemented as CSS variables consumed by Tailwind/shadcn; components never hardcode hex values.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `background` | `#F3F2EC` | `#0B1530` | page ground |
| `surface` | `#E4E8F0` | `#14213F` | cards, sidebar, ghost buttons |
| `surface-raised` | `#FBFBF8` | `#1A2A4D` | comments, letters, modals |
| `border` | `#CFD6E3` | `#2B3B61` | hairlines, card borders |
| `primary` | `#3D5A8A` | `#9DB5E1` | buttons, links, active states |
| `secondary` | `#7A5E10` | `#FFD24D` | tags, subtle accents (firefly gold) |
| `text` | `#1B2540` | `#EEF2FF` | body text, headings |
| `text-secondary` | `#3A4661` | `#C5CFE6` | card body text |
| `muted` | `#5F6A84` | `#8E9BBA` | timestamps, hints, placeholders |
| `danger` | `#B3392F` | `#F08A80` | delete, deactivate, error text (dark value clears 4.5:1 on cards) |
| `glow` | `#FFE7B3` | `#FFE7B3` | firefly light: text and accents over the forest image |

Rules:

- **Never pure black or pure white.** Text is night ink on cream (light) and soft cream on night blue (dark) - the woods survive both modes.
- Dark mode is **the same woods at night**, not an inversion: accents brighten (`primary` `#3D5A8A → #9DB5E1`, `secondary` `#7A5E10 → #FFD24D`, `danger` `#B3392F → #F08A80`) so they stay visible on dark ground; backgrounds stay blue-toned, never neutral gray or `#000`.
- `secondary` gold in light mode was darkened from `#8F6F12` (4.2:1) to `#7A5E10` on 2026-11-15 so small gold text (question numbers, tags) reaches AA on every light ground: 5.5:1 on `background`, 5.0:1 on `surface`, 5.9:1 on `surface-raised`. Still use it for tags, icons, and accents, not for body text.
- `danger` is visually distinct from `primary` blue - destructive actions must never look like ordinary primary actions.

## 2. Theme Behavior

- App areas (`/app`, `/psychologist`, `/admin`): night by default, so the forest's mood carries into the app; the user menu offers light and "follow device" (`prefers-color-scheme`) as well, and the choice is kept per user in the browser.
- Controls in the app shell (language, account, menu) are quiet text buttons: no outline, no gold, a soft `foreground/5` fill on hover. The active menu item is a soft `foreground/7` fill, not an outlined pill. The forest's firelight stays on the app wordmark at night.
- **Gold means attention.** In the app, `secondary-accent` marks only what needs someone: unread message counts, the dot on the phone menu button, a draft waiting to be finished. Not outlines, menu text or decoration.
- **Rows, not boxes.** Lists (modules, forums, people) are rows split by 1px `border` lines; a filled box is kept for something that stands apart, such as an item waiting for the counselor's action. Pills are for buttons and count badges only.
- **Tables only for real rows and columns.** Analitik is the one table: per group, people down the side and the group's modules (M1, M2...) across the top. Its marks carry the state by shape, not only colour: filled for shared, a ring for a draft, dashed for not started. On a wide screen the columns have a fixed width, so M1 sits in the same place in every table.
- **List and detail.** Gelen Kutusu, Gruplar and Modüller show a list on the left and the chosen item beside it on a wide screen; on a phone the list comes first and the item opens as its own screen with a back link. Each item has its own address (`/psychologist/groups/:groupId`, `.../modules/:moduleId`), so it can be linked and the back button works.
- **Like a desk.** The participant's module page and the forum share one grid: on a wide screen the brief (title, a short lead, the numbered questions) stays in view on the left while the writing or the posts scroll on the right. On a phone the brief comes first and its questions fold into one quiet "Yönlendirici sorular" line.
- **Comment fields wait behind a button.** Under each forum post is a quiet "Yorum yaz" ("İlk yorumu yazın" when there are no comments yet), so a forum of several posts is not a stack of empty boxes. The field opens with the cursor already in it and folds away after sending. A counselor writes no comments and gets a quiet "Kaldır" on each one instead.
- **Long forms live on the page, not in a dialog.** A module's texts and questions are edited in the detail area beside the list, at their own address (`.../modules/:moduleId/edit`, `.../modules/new`); a question field starts one line tall and grows with its text. Dialogs are kept for short things: a name, or a question that needs a yes.
- **Show content the way its reader meets it.** The module view on Modüller follows the participant's module page: the description, then the module's rules, then the numbered questions. Where a module comes from ("Temel", "Genel", "Kendi modülüm") is plain text under the title, not a coloured pill.
- **Quiet row actions, ask before taking away.** Adding is a quiet "+" text button that opens its picker only when clicked. Actions on a row ("Çıkar", "Kaldır") are quiet text that shows when the row is pointed at or focused, and always on a touch screen; rarer actions (rename, delete) sit in a "..." menu. Anything that takes something away from people asks first, and the dialog says what is kept (their writing, the forum).
- **Page titles** share the `title-page` utility in `style.css`: large (34 to 48px), regular weight, tracking -0.03em.
- **Paper grain:** a faint generated noise (`--grain`, an inline SVG) lies on the page ground and the app shell, dark specks by day and light ones at night, so the cream and navy read as paper, not flat screen colour.
- **The forest inside the app:** the participant home opens with a band of the welcome page's forest, fading into the page (full at night, 70% by day).
- The public forest pages (welcome at `/`, login) are **always night**: the page root carries the `dark` class, so they use the dark token set whatever the device prefers. Anything rendered in a portal (menus, dialogs, toasts) opened from these pages gets the `dark` class passed to it, because portals mount outside the page root.
- The browser and installed-app top bar (`<meta name="theme-color">`) matches the page background: night navy `#0B1530` by default and on the forest pages, cream `#F3F2EC` while an app area is in light mode. `lib/theme.ts` switches it with the theme.
- Native controls follow the theme too: `:root` sets `color-scheme: light` and `.dark` sets `color-scheme: dark`, so the audio player, checkboxes, scrollbars and textarea handles are dark at night and light by day.
- Both themes are first-class: every screen is checked in both before shipping.

## 3. Typography

Three faces, assigned by **content role** - all self-hosted (no runtime Google CDN), all OFL-licensed, all loaded with `latin` + `latin-ext` subsets (Turkish ğ, ş, İ, ç, ö, ü verified):

| Face | Role | Weights |
|---|---|---|
| **Hanken Grotesk** | UI: headings, buttons, labels, module content & rules | variable 400-700 |
| **Nunito Sans** | Everything users write: responses, comments | 400 / 600 / 700 |
| **Playwrite DE LA** | Letters only (Module 3 display *and* input) | 400 |

Rules:

- Playwrite DE LA is the **plain variant - never the "Guides" variant** (that one renders school-notebook guide lines).
- Playwrite is decorative: minimum size 18px, generous line-height (~2), never used for UI, body text, or anything long outside the letter context.
- System font stacks declared as fallbacks behind all three.
- Body text ~16px base; line length capped near 65-70ch in reading contexts (module content, responses).

**Licenses:** all three fonts are SIL OFL - commercial use and self-hosting permitted, no UI attribution required (license files ship with the font assets in the repo).

## 4. Shape & Elevation

- **Rounded everywhere**: soft radii (roughly Tailwind `rounded-xl`-`rounded-2xl` for cards/modals, full pill for buttons and tags). No sharp corners - softness is a deliberate emotional choice for this audience.
- **Shadows only on overlays** (modals, dropdowns, toasts): soft, night-tinted, low-contrast. Everything else sits flat on the cream/night layers, separated by `surface` steps and hairline borders.

## 5. Spacing & Layout

- Tailwind's default spacing scale, used as-is.
- The participant area breathes: one primary thing per screen (the prompt, the writing area, the forum), no dense multi-column layouts. The desk layout (the brief beside the page) opens only on wide screens.
- Admin/psychologist areas may be denser (tables, lists) but use the same tokens, radii, and type - one product, two tempos.

## 6. Accessibility Baseline

- WCAG AA contrast for text on all token pairings, both themes.
- Visible focus rings (primary-colored) on all interactive elements.
- Touch targets ≥ 44px in the mobile participant area.
- `prefers-reduced-motion` respected; motion is minimal by default.
- Deleted-comment placeholders, empty states, and errors are written in plain, warm Turkish - microcopy is part of the design system.

## 6.1 Terminology

- The psychologist role is called **"danışman"** everywhere in the user-facing UI (e.g. "Danışmanım"); code, database, and docs keep `psychologist`. The English UI uses "counselor".

## 7. Implementation Notes

- Tokens live once as CSS variables in `apps/web/src/style.css` (`:root` = light; `.dark` = dark overrides). Tailwind v4 has no config file: the `@theme inline` block maps each variable to a utility (`bg-surface`, `text-muted`, `text-glow`), and shadcn components consume the same variables.
- Alias tokens (`popover`, `card`, `muted`, `accent`, `secondary` point at `surface` or `surface-raised`) are restated inside `.dark`. A CSS variable alias resolves where it is declared, so without this a page themed dark on its own would still get the light values.
- A new token is a new row in the table above, in the same change. Components never hardcode hex values; a one-off colour that cannot be expressed with a token is a sign the table is missing a row.
- Fonts self-hosted as woff2 in `apps/web` (subsets: latin + latin-ext), declared via `@font-face` with `font-display: swap`.
- The app icon is a watercolor firefly rising toward the upper right on night navy `#0B1530`, its lantern glowing in firefly gold: the forest's one warm light. It is a raster PNG on purpose (watercolor texture cannot be drawn as vector shapes). The manifest's background and theme color are the same night navy, so the splash screen flows into the forest login page.
