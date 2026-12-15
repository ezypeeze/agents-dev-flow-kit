---
name: design-fixes
description: Fix UI, logo and brand looks without losing the brand. Use whenever changing colours, contrast or the style of an interface or a logo (.vue, .tsx, .jsx, .css, .scss, .svg, .html).
---

# Design fixes keep the brand

- Never fix legibility by flattening a brand colour to one uniform tone (for example a two-colour brand recoloured to plain white). The brand colours are the brand.
- Measure first: the contrast of each brand colour on the real background (WCAG 3:1 or more for graphics, 4.5:1 for text).
- Render several candidates at real size on the real background and look at them. Prefer the one that keeps the brand: an outline or keyline, a darker tint of the same hue, a supporting background.
- Put the contrast values in the commit or the PR.
