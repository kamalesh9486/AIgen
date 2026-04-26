# Design System Specification: Editorial Fluidity
 
## 1. Creative North Star: The Living Prism
This design system moves away from the rigid, "boxed-in" nature of traditional SaaS interfaces. Our North Star is **The Living Prism**—an approach where light, depth, and fluid motion define boundaries rather than physical lines. 
 
We embrace an **Editorial High-End** aesthetic. This means prioritizing dramatic typographic scales, intentional asymmetry, and "Liquid Glassmorphism." The goal is to make the digital interface feel like a premium physical object—a piece of machined glass or a high-end editorial spread—where content breathes and surfaces interact with "viscous" elegance.
 
---
 
## 2. Tonal Architecture & Colors
 
### The "No-Line" Rule
**Strict Mandate:** Designers are prohibited from using 1px solid borders for sectioning or containment. 
Boundary definition must be achieved through:
1.  **Surface Shifts:** Placing a `surface-container-high` element against a `surface` background.
2.  **Stacking:** Using subtle elevation through tonal shifts (e.g., `surface-container-lowest` cards on a `surface-container` section).
3.  **Negative Space:** Using the spacing scale to create groupings.
 
### Dark Mode: Fluid Prism
The Dark Theme is deep, immersive, and high-contrast. It utilizes "Electric Purple" and "Cyan" to create a technical yet ethereal atmosphere.
- **Surface:** `#0b1326` (The foundational void)
- **Primary:** `#ccbdff` (Electric Purple - for high-action CTAs)
- **Secondary:** `#00e5ff` (Cyan - for accents and technical data)
- **Glass Surfaces:** High-transparency `surface-container` with a **40px backdrop blur**.
 
### Light Mode: Ethereal Engine
The Light Theme is airy, clean, and professional, using "Technical Indigo" for authority.
- **Surface:** `#f8f9ff` (Bright, cool-tinted canvas)
- **Primary:** `#37009b` (Technical Indigo)
- **Secondary:** `#006780` (Cyan)
- **Glass Surfaces:** White at 70% opacity with a **30px backdrop blur**.
 
### Signature Textures
Avoid flat fills for primary elements. Use **Liquid Gradients**:
- **Action Gradient:** `primary` (#ccbdff) to `primary_container` (#564a83) at a 135° angle.
- **Surface Glow:** Use a radial gradient of `secondary` at 5% opacity in the top-left corner of large containers to simulate a light source.
 
---
 
## 3. Typography: Editorial Authority
We pair the geometric authority of **Manrope** with the functional clarity of **Inter**.
 
*   **Display & Headlines (Manrope):** High contrast, tight letter-spacing (-0.02em). Use for bold statements and section headers. This is your "Editorial" voice.
*   **Body & Labels (Inter):** Optimized for readability. Use standard tracking and generous line heights (1.5x) to ensure the interface feels spacious.
 
| Role | Font | Size | Weight | Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **Display-LG** | Manrope | 3.5rem | 700 | Hero headers |
| **Headline-MD**| Manrope | 1.75rem | 600 | Section titles |
| **Title-LG** | Inter | 1.375rem | 500 | Card titles |
| **Body-MD** | Inter | 0.875rem | 400 | Standard text |
| **Label-MD** | Inter | 0.75rem | 600 | Caps/Technical data |
 
---
 
## 4. Elevation & Depth: The Layering Principle
 
### Tonal Stacking
Instead of shadows, we use the Material Design surface tiers. To create a "lifted" card:
1.  **Level 0 (Background):** `surface`
2.  **Level 1 (Section):** `surface-container-low`
3.  **Level 2 (Card):** `surface-container-high`
 
### Ambient Shadows
When an element must "float" (e.g., a Modal or Popover), use an **Ambient Shadow**:
- **Blur:** 60px
- **Color:** `on-surface` at 6% opacity.
- **Spread:** -10px (to keep the shadow "tucked" and natural).
 
### The "Ghost Border"
If accessibility requires a container definition (e.g., an input field), use a **Ghost Border**: `outline-variant` at **20% opacity**. Never use 100% opaque lines.
 
---
 
## 5. Components
 
### Buttons (The Liquid CTA)
*   **Primary:** Gradient fill (`primary` to `primary_container`). Border-radius: `xl` (3rem). Subtle outer glow on hover using `primary` at 20% opacity.
*   **Secondary (Glass):** `surface-container` at 40% opacity + 20px blur. 1px Ghost Border.
*   **Tertiary:** Text-only with `primary` color. Interaction triggers a `surface-container-lowest` background pill.
 
### Cards & Containers
*   **Radius:** Always use `xl` (3rem) for main containers and `md` (1.5rem) for nested items.
*   **Separation:** No dividers. Use a 48px or 64px vertical gap between list items or shift the background color of alternating rows by one "tier" (e.g., `surface` to `surface-container-lowest`).
 
### Input Fields
*   **Style:** Minimalist. `surface-container-low` background. 
*   **Active State:** The "Ghost Border" transitions to 100% `primary` opacity, and the background shifts to `surface-container-lowest`.
 
### Fluid Motion
*   **The "Viscous" Feel:** Transitions should use a custom Cubic Bezier: `bezier(0.2, 0.8, 0.2, 1)`. 
*   **Interaction:** Elements should feel like they are moving through a liquid medium—slightly slowed starts with a smooth, "settling" finish.
 
---
 
## 6. Do’s and Don’ts
 
### Do
*   **Do** use overlapping elements (e.g., a glass card partially covering a headline) to create depth.
*   **Do** use asymmetrical layouts. A 60/40 split is often more "editorial" than a 50/50 split.
*   **Do** use `tertiary` (Amber) sparingly for "Warning" or "Gold Tier" accents only.
 
### Don't
*   **Don't** use `#000000` or pure grey. Every "neutral" color must be tinted with the surface's cool or deep blue hue.
*   **Don't** use standard 4px or 8px corners. If it isn't noticeably rounded (`md` or `xl`), it doesn't belong in this system.
*   **Don't** use divider lines (`
`). If you feel the need for a line, use white space instead.
