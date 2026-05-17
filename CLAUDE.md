# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**NukEd** — an interactive educational site for nuclear physics. Built with SvelteKit 2 + Svelte 5 (runes mode forced), TypeScript, Tailwind CSS v4, and mdsvex for content. Static pre-rendered deployment via `@sveltejs/adapter-static`.

## Commands

```sh
npm run dev              # Dev server
npm run build            # Production build (vite build + svelte-package)
npm run preview          # Preview production build
npm run check            # Type-check with svelte-check
npm run lint             # Prettier check + ESLint
npm run format           # Prettier write
npm run test             # Run vitest once (unit + component)
npm run test:unit        # Vitest in watch mode
```

## Architecture

```
src/
├── app.css                # Global styles, Tailwind theme tokens, CSS custom properties
├── app.html               # HTML shell
├── lib/
│   ├── index.ts           # Library entry point (re-exports)
│   ├── components/
│   │   ├── basicSim/      # Reactor simulator: BasicSim.svelte, UIOverlay.svelte, Legend.svelte, renderer.ts, IsotopePicker.svelte
│   │   ├── Cursor.svelte  # Custom animated atom cursor
│   │   ├── Footer.svelte
│   │   ├── Latex.svelte   # KaTeX wrapper for dark theme
│   │   └── SceneCycler.svelte  # Crossfading canvas background scene manager
│   ├── physics/
│   │   ├── engine.worker.ts  # Web Worker: Monte Carlo neutron transport, k-eff tracking
│   │   └── isotopeData.js    # Isotope database, cross-sections, presets
│   └── scenes/
│       ├── ParticleField.js     # Floating particle field (hero background)
│       ├── ChainReaction.js     # Grid-based chain reaction visualization
│       ├── ShockwaveRipple.js   # Expanding ring pulses
│       └── ProbabilityCloud.js  # Gaussian electron-cloud blobs
└── routes/
    ├── +layout.svelte     # Root layout (imports app.css, mounts Cursor)
    ├── +layout.ts         # prerender = true, trailingSlash = 'always'
    ├── +page.svelte       # Landing page with hero + topic cards
    ├── simulator/+page.svelte  # Full-screen simulator page
    └── docs/
        ├── +layout.svelte      # Docs layout with sidebar nav
        └── *.svx               # mdsvex articles (LaTeX math via remark-math + rehype-katex)
```

### Key patterns

- **Physics in a Web Worker**: `engine.worker.ts` runs the Monte Carlo simulation off the main thread. The main thread (`BasicSim.svelte`) receives serialized snapshots via `postMessage` and renders them on a 2D canvas via `requestAnimationFrame`. Communication messages: `init`, `config`, `scan`, `start`, `pause`, `reset`.
- **Svelte 5 runes**: The project forces runes mode (`runes: true` in svelte config). Uses `$state`, `$derived`, `$effect`, `$props` throughout — no legacy stores.
- **Design tokens**: Defined as Tailwind `@theme` variables in `app.css` with CSS custom property fallbacks. Palette: Deep Obsidian (`#000`/`#111`/`#1a1a1a` background hierarchy), Nuclear Spectrum (orange `#ff6b2b`, red `#e8221a`, yellow `#f5c518`), Cherenkov blue (`#00cfff`). Typefaces: Lato (headings, thin/light), Inter (body), JetBrains Mono (data readouts/monospace).
- **Scenes**: Canvas-based animated backgrounds with a common interface (`init`, `start`, `stop`, `destroy`, `onResize`). `SceneCycler` crossfades between two canvas elements using `opacity` transitions.
- **Testing**: Vitest with two projects — `client` (Playwright Chromium for `.svelte.{test,spec}` files) and `server` (Node for `.test.{js,ts}` files). Component tests use `vitest-browser-svelte`.
- **Content**: Articles are `.svx` (mdsvex) files with YAML frontmatter (`title`, `description`, `criticality`). LaTeX math uses `$$` delimiters. Pages are fully pre-rendered.
