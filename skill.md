# Web UI/UX Craft Skill — Engine Launcher

> Working standard for interface craft, hyper-realistic frosted soap-bubble materials, grapheme-level language morphing, human product copy, and mobile-first responsive layout in this repository.

## 1. Product-First UI/UX
- **Make state visible:** Every control shows idle, hover, active, loading, and complete states clearly.
- **Familiar patterns:** Navigation labels say where links go; icons support text rather than replacing it.
- **User control:** Overlays close cleanly via backdrop click or Escape; motion never hijacks scroll or layout.
- **Consistency:** Shared header, switches, bubble controls, and footer behave identically across the homepage, tool docs, and charting guides.
- **Quiet hierarchy:** Priority comes from spacing, typography scale, alignment, and contrast—not decorative noise.

## 2. Modern Product Site vs. Generic AI-Looking Site
- **Real artifacts only:** Use verified tool names, actual Stable/Beta version numbers, real screenshots (`assets/karussel/*.png`), official icons (`assets/web/icons/*.png`), and concrete Windows/HWID constraints.
- **Zero AI visual clichés:** No glowing background orbs, no neon outer glows, no gradient headline text, no filler KPI tiles, and no repeated 3-column buzzword grids.
- **Restrained studio palette:** Neutral Studio Alabaster (Bright) and pure Obsidian Carbon (Dark) paired with a single crisp Steel/Cobalt accent (`#1d4ed8` light / `#60a5fa` dark) meeting WCAG AA/AAA contrast.

## 3. Hyper-Realistic Frosted Glass & Apple iOS Soap Bubbles
- **Physical optics, not neon:** A realistic soap bubble relies on:
  1. Translucent frosted backdrop (`backdrop-filter: blur(18px) saturate(165%)`) with solid fallback for `prefers-reduced-transparency: reduce`.
  2. Razor-thin thin-film iridescence along the rim (subtle cyan/pearl/rose Fresnel border sheen at low opacity—never bright neon).
  3. Dual specular reflections: a curved upper-left highlight crescent and a soft lower-right caustic bounce.
  4. Inner meniscus depth (`inset` specular top edge + subtle bottom inner rim shadow) and zero outer colored glow.
- **Navigation bubble lifecycle:** Clicking or activating a new navbar item pops the previous glass bubble (brief surface-tension swell, collapse, and tiny refracting micro-droplets) and inflates a fresh bubble under the newly active item—without shifting layout.
- **Button near-burst physics:** Hovering a button triggers a subtle surface-tension wobble (as if the bubble membrane is just shy of popping) plus a small translucent soap bubble near the pointer that swells with specular sheen and bursts cleanly without blocking labels or clicks.

## 4. Grapheme-Level Language Morph (`EN <-> 中文`)
- Animate language changes character by character using `Intl.Segmenter(..., { granularity: 'grapheme' })` (with spread fallback).
- **EN -> 中文:** Sweeps left-to-right grapheme by grapheme.
- **中文 -> EN:** Sweeps right-to-left grapheme by grapheme.
- Rapid repeated toggles cancel in-flight morphs cleanly and always restore plain text nodes (zero leftover wrapper spans).
- Respect `prefers-reduced-motion: reduce` with immediate plain swaps.

## 5. Mobile-First Flex & Accessibility
- Designed from 320px upward with fluid `clamp()` sizing, `minmax(0, 1fr)` grids, `overflow-wrap: anywhere` on `code`/`a`, and `overflow-x: clip` on `body`.
- Safe-area insets (`env(safe-area-inset-*)` + `viewport-fit=cover`) on sticky chrome and mobile popovers.
- Minimum `44 × 44px` primary touch targets on coarse pointers.
- Keyboard focus rings (`:focus-visible`), semantic landmarks, valid heading hierarchy, and `forced-colors: active` support.

## 6. Human-Sounding Copy (Anti-AI-isms)
- Write like the actual developer: direct verbs, concrete formats/features, honest limits, and varied sentence length.
- Cut inflated claims (*seamless, revolutionary, unlock, ultimate, precision-crafted*), negative parallelisms (*not just X, but Y*), and repetitive three-part slogans.
- Keep English and Simplified Chinese equivalent in meaning, not mechanically padded.

## 7. Verification & Packaging Rules
- Validate JS syntax (`node --check`), CSS brace balance, all local asset/page links, and zero sensitive leaks before packaging.
- Produce a clean deployable `.zip` excluding `.git` and temporary files; treat the archive as a local artifact until explicitly pushed/deployed.
