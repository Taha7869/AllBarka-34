---
trigger: always_on
---
# Loading page and speed (owner rule, 8 December 2026)

Applies to every AllBarka website (and any future site of the owner's). Blueprint and roadmap: https://claude.ai/artifact/Ks7rokqvMDWwiZbREyMT6i

1. **The opener stays until the home is ready.** The index.html lid-lift opener (first visit to `/`) lifts only when the first screen is fully ready: main JS has run, the hero photo is decoded, catalogue and storefront content have answered (or 1.5 s passed), and the above-the-fold sections are rendered. Nothing may jump or appear half-built after it lifts.
2. **Hard cap 2.5 s.** The opener lifts at 2.5 s whatever happens, so a slow network never traps a customer. Never lengthen the opener on purpose: Google's LCP counts from when it lifts.
3. **After the opener:** below-the-fold sections and the code for `/shop`, `/product/*` and `/gifting` prefetch on scroll or idle (not on Data Saver or 2G). Every other page loads on click, with a skeleton.
4. **Repeat visits** skip the opener or keep it very short.
5. **Measure real customers:** Web Vitals (LCP, CLS, INP) to the first-party `/api/events`, no cookies, no visitor ids.
6. **Pass mark:** a mid-range phone on 4G lifts the opener within 1.5 s (p75), CLS below 0.05, no blank or half-built section.
7. **Guardrails already enforced in CI:** first-paint bundle budget (`scripts/ci/bundle-budget.json`); the full catalogue seed, UR/AR dictionaries, Firebase, GSAP, motion and below-fold sections are never preloaded. Raise a budget only on purpose, with a reason in the commit.
