# UI prototype

Build a comparison surface when the question concerns layout, hierarchy, interaction, or visual direction.
Use `lavish-axi` for a visual review surface and its installed `lavish` owner skill for the current workflow.

## Variants

Create at least three meaningfully different approaches unless the user requested a specific count.
Vary hierarchy, density, navigation, and interaction model rather than only color or border radius.

Keep all variants on one local route or entry point.
Provide a visible switcher and a stable URL parameter for each variant when the framework supports it.

Use realistic content and edge cases:

- Long and short labels.
- Empty, loading, error, and success states.
- Narrow and wide viewports.
- Keyboard focus and obvious interaction feedback.

## Evidence

Capture a screenshot of every variant at the relevant viewport through `chrome-devtools-axi`; use `browser-control` for retained evidence.
Inspect spacing, alignment, typography, contrast, overflow, and state consistency.
Record which variant best answers the design question and what still needs validation.

The prototype is complete when the variants make the tradeoffs visible, the selected direction is evidence-backed, and no prototype route is mistaken for production work.
