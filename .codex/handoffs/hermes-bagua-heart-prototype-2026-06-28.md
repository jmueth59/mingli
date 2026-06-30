# Hermes Handoff: Bagua Heart Prototype

Date: 2026-06-28
Project: `/Users/chenchao/mingli`

## Current Version

Primary prototype:

`/Users/chenchao/mingli/public/prototypes/bagua-heart.html`

Frozen snapshot for this handoff:

`/Users/chenchao/mingli/public/prototypes/snapshots/bagua-heart-hermes-handoff-2026-06-28.html`

Previous saved baseline before the surface-wave work:

`/Users/chenchao/mingli/public/prototypes/bagua-heart-saved-before-surface-wave.html`

Local URLs:

- Dev server: `http://localhost:3000/prototypes/bagua-heart.html`
- Static file: `file:///Users/chenchao/mingli/public/prototypes/bagua-heart.html`

## Design Target

This is a standalone visual prototype inspired by `https://tol.is/heart`, adapted into a Chinese metaphysics visual language.

The target feel is:

- A dark-space, high-mystery floating Bagua disk.
- 3D point-cloud style rather than flat SVG.
- Central Taiji rendered as particles.
- Outer Bagua / compass layer as sparse, dim point geometry.
- Slow counter-rotation between center and outer layers.
- Occasional asteroid-like impacts on the disk, producing particle-based ripple waves.
- Galaxy dust background moving slowly behind the object.

Avoid adding explanatory text, titles, labels, feature copy, or obvious UI buttons.

## Current Behavior

- Central Taiji rotates counterclockwise.
- Outer disk / Bagua / compass layer rotates clockwise.
- Both rotation periods are `120s` per full turn.
- Random impacts occur every `5-8s`.
- Clicking near the disk creates a local impact wave and delays the next random impact by at least `5s`.
- Impact duration is about `5.8-7.2s`.
- Impact rings are dotted ellipses, not solid strokes.
- Impact field also lifts particles along the virtual Z axis, creating a subtle surface-wave deformation.
- Galaxy dust band is intentionally wide and low saturation.

## Important Implementation Notes

Everything is currently contained in one static HTML file:

`public/prototypes/bagua-heart.html`

No package dependency was added.

The implementation is plain Canvas 2D with manual pseudo-3D projection.

Key sections:

- `layerSpin(kind, time)`: controls center vs outer layer rotation.
- `layerLag(kind)`: controls elastic lag by particle layer.
- `addTaiji(radius)`: builds the central Taiji particle shape.
- `kind === 10`: Taiji boundary lines and small-circle outlines. This must stay in the inner layer so the S-curve and small-circle outlines rotate with the Taiji.
- `drawGalaxy(time)`: galaxy dust background.
- `scheduleImpacts(time)`: random impact timing.
- `addImpact(x, y, time, power)`: creates an impact event.
- `impactField(point, time)`: computes impact brightness, tint, and Z-lift per particle.
- `drawDottedEllipse(...)`: dotted visible impact ripple.
- `drawImpactBlooms(...)`: draws impact core, short trail, and dotted ripple rings.

## Critical Current Parameters

Rotation:

```js
const oneTurnPerTwoMinutes = TAU / 120;
```

Random impact interval:

```js
nextImpactAt = time + 5 + Math.random() * 3;
```

Impact duration:

```js
duration: 5.8 + Math.random() * 1.4
```

Impact wave width:

```js
const widthBand = diskRadius * (0.0525 + progress * 0.09);
```

Galaxy width:

```js
const bandHeight = Math.min(width, height) * 1.16;
ctx.scale(1, 0.62);
```

## Known Visual Fixes Already Applied

- Removed the central red seal and `卦` character.
- Replaced center with a mathematically constructed Taiji.
- Corrected the Taiji S-curve from a sine approximation to two semicircle geometry.
- Removed visible diagonal scan beam.
- Replaced scan highlight with asteroid-impact ripple.
- Replaced solid impact rings with dotted ripple rings.
- Fixed Taiji S-curve and small-circle outlines so they rotate with the central Taiji layer.
- Preserved a version before the surface-wave / impact work.

## Current Cautions

- `kind=10` is important. It represents Taiji boundary and eye outlines. If it is not included in the inner layer logic, those lines desync from the Taiji body.
- The page may look different between `file://` and `localhost` only because browser zoom / viewport and cache can differ. Prefer `http://localhost:3000/prototypes/bagua-heart.html` for normal testing.
- The prototype is intentionally not yet wired into the production homepage.
- There are unrelated existing worktree changes in `src/app/globals.css` and `src/app/home-client.tsx`; do not revert them unless explicitly asked.

## Suggested Next Work

1. Tune `drawDottedEllipse()` so impact dots align more naturally with the disk perspective.
2. Add optional hover-nearest-point impact, so pointer movement can create tiny low-power ripples without clicking.
3. Consider moving this from standalone HTML into a React client component only after the visual direction is approved.
4. If integrating into homepage, preserve a reduced-motion fallback and keep the particle count bounded for mobile.

## Verification Done

Latest syntax check:

```bash
perl -0777 -ne 'print $1 if /<script>\s*(.*?)\s*<\/script>/s' public/prototypes/bagua-heart.html > /tmp/bagua-heart-script.js && node --check /tmp/bagua-heart-script.js
```

Result: passed.

