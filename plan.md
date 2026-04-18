# Nuclear Physics Learning Site — Implementation Plan (Detailed)

## 1 — Overview

This document converts the current outline into a concrete, phase-driven implementation plan with deliverables, prioritized todos, dependencies, acceptance criteria, testing, and open questions. The goal: ship an accessible, interactive educational site with a visually engaging simulator, quality-written curriculum, and safe, pre-rendered deployment.

## 2 — Design & Style (from original plan)

- **Palette:**
  - **Base:** `#101010` (Deep Obsidian background)
  - **Nuclear Spectrum:** Radiant Orange, Heat Red, Plasma Yellow
  - **Radiation:** Cherenkov Blue (for high-energy neutrons)
- **Typography:** Lato (Thin/Light for a modern scientific feel), Inter (Standard UI), JetBrains Mono (Data readouts)
- **Atmosphere / Effects:**
  - High-contrast "glow" effects (bloom) for highlights and data readouts
  - Minimalistic text layouts with ample whitespace
  - Parallax scrolling to add depth between hero and content layers

## 3 — Goals

- Provide an approachable learning path for nuclear/atomic concepts.
- Deliver a performant, interactive simulator (client-side Web Worker) with presets for teaching concepts.
- Host pre-rendered, SEO-friendly content (mdsvex) with LaTeX support and accessible UI.

## 4 — Non-goals / Constraints

- Not a replacement for professional nuclear engineering tools.
- No server-side physics computation; all heavy compute must run in secure Web Workers client-side.
- Avoid publishing actionable instructions for weaponization—content remains educational and conceptual.

## 5 — Assumptions

- Project uses SvelteKit + adapter-static, Tailwind for styling, mdsvex for content.
- CI/CD will run builds and publish artifacts to a static host (TBD).
- Team includes at least one front-end dev and one technical writer or subject-matter reviewer.

## 6 — High-level Phases

Phase A — Project setup & infra
Phase B — Core simulator engine (physics worker + visuals)
Phase C — UI components and integration (pickers, controls, overlays)
Phase D — Content pipeline (mdsvex, LaTeX styling, article templates)
Phase E — Polish (accessibility, testing, performance)
Phase F — Pre-render, CI/CD, and deploy

## 7 — Deliverables (per phase)

- A: Repo scripts, dev environment docs, TypeScript config, Tailwind, mdsvex baseline.
- B: Web Worker Monte Carlo scaffold with deterministic presets and perf budget.
- C: Reusable Svelte components (IsotopePicker, BasicSim, UIOverlay). Embedded mini-sims.
- D: 6 canonical articles with interactive presets and math rendering.
- E: Lighthouse score > 90, keyboard navigation, ARIA labels, color-contrast checks.
- F: Automated build + deploy to chosen host, pre-rendered pages with meta tags.

## 8 — Detailed Task Breakdown (todos)

Major tasks (IDs used in DB):

- setup-project — Initialize repo config, install deps, add README/CONTRIB
- setup-tailwind-mdsvex — Configure Tailwind, PostCSS, mdsvex, remark/rehype plugins
- implement-physics-worker — Create worker skeleton, RNG, deterministic presets
- isotope-data — Add isotope Z/N database, element name mapping, basic properties
- build-simulator-core — BasicSim.svelte wiring, render loop, communication with worker
- ui-components — IsotopePicker, UIOverlay (sliders, SCRAM), Latex wrapper
- visuals-and-shaders — Hero shader, neutron trails (canvas or WebGL)
- content-pipeline — Article templates, mdsvex frontmatter, sample article
- tests-ci — Basic unit tests for worker logic, integration tests, setup CI build
- accessibility-audit — Keyboard nav, ARIA, color contrast, screen reader checks
- pre-render-deploy — adapter-static config, pre-rendering, deploy workflow

## 9 — Dependencies (todo_deps)

- build-simulator-core depends on implement-physics-worker and isotope-data
- ui-components depends on build-simulator-core
- content-pipeline depends on setup-tailwind-mdsvex and ui-components
- pre-render-deploy depends on tests-ci and content-pipeline

## 10 — Acceptance Criteria

- Simulator runs at 60FPS on mid-range device when visuals are enabled; 30FPS acceptable with max settings.
- Worker never blocks main thread; CPU budget enforced via batch ticks.
- Math renders correctly in articles (inline + block) and matches dark theme.
- 6 sample articles published with one embedded interactive mini-sim each.
- CI builds succeed and deploys publish pre-rendered HTML with correct meta tags.

## 11 — Testing & QA

- Unit tests for deterministic worker components (random seeds, lifecycle).
- Visual regression snapshots for core components and hero shader.
- Lighthouse audits and manual accessibility pass.
- Content review pass for safety and technical correctness (SME review).

## 12 — Risk & Mitigation

- Risk: Physics complexity spills into unsafe or sensitive detail. Mitigation: Keep simulator parameters conceptual and include explicit content guidelines.
- Risk: Worker performance varies across devices. Mitigation: add quality presets and reduce particle counts on mobiles.

## 13 — Timeline (recommended order of implementation)

1. Project setup (setup-project, setup-tailwind-mdsvex)
2. Data & worker (isotope-data, implement-physics-worker)
3. Simulator UI & core (build-simulator-core, ui-components)
4. Content scaffolding (content-pipeline)
5. Visual polish (visuals-and-shaders)
6. Testing & CI (tests-ci)
7. Accessibility and deploy (accessibility-audit, pre-render-deploy)

## 14 — Next actions (immediate)

- Create todos in the session DB (done programmatically).
- Confirm deployment target and desired simulation fidelity (questions below).

## 15 — Open Questions (to be asked via the assistant UI)

1. Which hosting platform should be targeted for deployment? (Netlify, Vercel, GitHub Pages, Self-hosted)
2. What level of simulation fidelity is desired for public release? (Conceptual / Moderate / High)
3. Are subject-matter experts available to review technical content before publishing?
4. Who will author the initial 6 canonical articles?

---

If this plan looks correct, confirm answers to the open questions and work will start on 'setup-project' and 'setup-tailwind-mdsvex'.

<!-- End of plan -->
