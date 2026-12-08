---
trigger: always_on
---
# Loading page and speed (owner rule, 8 December 2026, revised the same evening)

Applies to every AllBarka website. Blueprint and roadmap: https://claude.ai/artifact/Ks7rokqvMDWwiZbREyMT6i

1. **Do not hold the opener until the whole home has loaded.** Holding it would delay Google's LCP and hurt ranking (owner decision). The index.html lid-lift opener stays as it is: first visit to `/` only, and it lifts at once. Change it only when measurement shows a need.
2. **First paint stays small.** The CI bundle budget (`scripts/ci/bundle-budget.json`) guards it; the full catalogue seed, UR/AR dictionaries, Firebase, GSAP, motion and below-fold sections are never preloaded. Raise a budget only on purpose, with a reason in the commit.
3. **Below-the-fold sections** load after the first paint with a same-height placeholder, so nothing jumps.
4. **Background loading:** after the first paint, prefetch the code for `/shop`, `/product/*` and `/gifting` on scroll or idle (not on Data Saver or 2G). Every other page loads on click, with a skeleton.
5. **Measure real customers:** Web Vitals (LCP, CLS, INP) to the first-party `/api/events`, no cookies, no visitor ids; decide speed work from these numbers, not guesses.
