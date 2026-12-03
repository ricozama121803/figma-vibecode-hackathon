/** Hackathon UI/UX Playbook: copy-ready style prompts. Paste one before the project brief, then the suffix. */
export const UNIVERSAL_SUFFIX =
  'Regardless of the selected style, define reusable semantic tokens for color, type, spacing, radii and elevation before implementation. Use a consistent 4px or 8px spacing system and reusable components. Maintain responsive layouts, accessible WCAG AA contrast, keyboard navigation, visible focus and reduced-motion support. Implement hover, pressed, disabled, loading, empty, error and success states. Use consistent iconography and clear primary actions. Avoid generic AI dashboard aesthetics, gratuitous cards and unrelated visual styles. Preserve functionality and prioritize usability. Build the core workflow first and apply the style consistently.'

export const PROMPTS = {
  swiss:
    'Design using a Minimalist/Swiss philosophy. Use a strict grid, generous whitespace, neutral colors with one accent, and clean sans-serif typography. Keep borders and radii restrained, with little or no shadow. Let alignment, spacing and typography establish hierarchy; avoid gratuitous cards, gradients and badges. Aim for precise, sophisticated clarity. References: Linear, Vercel.',
  brutal:
    'Design using a Neobrutalist aesthetic. Use thick 2–3px dark outlines, hard offset shadows, bold contrasting or deliberately clashing solid colors, oversized heavy sans-serif typography and blocky components. Introduce controlled asymmetry and unusual geometric shapes. Avoid soft gradients and blurred shadows. Keep actions unmistakable and layouts usable.',
  glass:
    'Design using frosted-glass surfaces, selective backdrop blur, translucent panels and subtle transparent borders. Use colorful blurred background shapes or soft gradients to communicate depth. Layer panels, controls and dialogs with restrained gloss and clear interaction feedback. Maintain readable foreground contrast and provide opaque fallbacks.',
  skeuo:
    'Design using modern Skeuomorphism. Make controls resemble recognizable physical objects, with realistic materials, textures, highlights and shadows. Maintain a consistent light direction. Give buttons, switches, sliders and knobs tactile feedback and intuitive physical behavior. Avoid realism that obstructs usability.',
  bento:
    'Design using a Bento Grid layout. Organize information into modular rectangular containers with varying sizes based on importance. Keep gaps, padding and corner radii consistent. Give each module one purpose; prioritize key information and actions with larger modules. Adapt the grid responsively and avoid nested cards. Reference Apple product layouts.',
  editorial:
    'Design using an Editorial/Magazine aesthetic. Use oversized expressive headlines, serif and sans-serif pairings, intentional asymmetry within a structured grid, generous margins and a restrained palette. Use strong imagery where appropriate. Separate content with typography and thin dividers rather than excessive cards.',
  terminal:
    'Design using a terminal-inspired developer aesthetic. Use monospace typography, dark surfaces, restrained accent colors, compact spacing, thin borders and rectangular components. Add keyboard shortcuts, command palettes and clear status indicators where useful. Avoid decorative gradients and animations. Prioritize efficient power-user workflows.',
  material:
    'Design following Material Design 3 principles. Define semantic color, typography, spacing and elevation tokens. Use consistent component variants, rounded shapes, tonal surfaces and predictable navigation. Provide clear interaction states and purposeful transition animations. Prioritize accessible, familiar workflows.',
  industrial:
    'Design using an Industrial/Technical aesthetic. Use structured high-density grids, rectangular components, thin dividers and neutral surfaces with semantic status colors. Emphasize measurements, units, system states and numerical data; use monospace for technical values. Avoid decorative shadows and excessive rounding. Make critical information immediately distinguishable.',
  clay:
    'Design using a Claymorphic aesthetic. Use soft inflated-looking components, rounded shapes, pastel colors with accessible contrast, and subtle inner and outer shadows. Use friendly typography, playful illustrations and purposeful microinteractions. Maintain generous spacing and simple navigation.',
  bauhaus:
    'Design using Bauhaus principles: form follows function. Use a disciplined grid, clean geometric sans-serif typography, generous whitespace and flat two-dimensional shapes such as circles, squares and triangles. Use red, yellow and blue as primary accents, or black and white with one primary accent. Eliminate unnecessary ornamentation and make geometric composition support the workflow.',
  neumorph:
    'Design using Neumorphism. Use a restrained, nearly monochromatic surface palette and paired light/dark soft shadows to make controls appear raised or recessed from the background. Use convex buttons, inset fields, tactile sliders and subtle highlights. Keep depth consistent; ensure controls have recognizable boundaries, accessible contrast and visible focus states.',
  retro:
    'Design using a Retro Futurist aesthetic inspired by past visions of the future. Choose either dark arcade neon or warm muted vintage colors. Use era-inspired display typography, restrained film grain, pixel-art or screen textures, and vintage graphics. Incorporate analog knobs, radio dials or retro buttons where appropriate. Use intentional asymmetry or overlapping compositions without compromising readability.',
  cyberpunk:
    'Design using a clean, modern Cyberpunk aesthetic, distinct from vintage Retro Futurism. Use dark surfaces with restrained neon blue, pink, purple or jewel-tone accents. Use geometric grids, futuristic typography, layered information and selective holographic or glowing effects. Use dystopian urban imagery only where relevant. Reserve glitch effects for decoration and keep text and controls clear.',
  flat:
    'Design using Flat Design. Use simple two-dimensional shapes, solid colors, clean sans-serif typography and ample whitespace. Establish hierarchy through size, weight and color. Use recognizable geometric icons, square or rounded solid-color buttons, and minimal illustrations. Avoid realistic textures, heavy shadows and unnecessary depth. Aim for scalable, clear interfaces.',
  sunset:
    'Design using an original neon-sunset crime-drama poster aesthetic, inspired by modern open-world game marketing set in a Miami-like city. Use a vivid sunset gradient (deep purple, magenta, hot pink, orange, gold), heavy condensed uppercase display type with gradient fills and hard drop shadows, a playful script accent, tilted polaroid/postcard collages, palm-tree and skyline silhouettes, and glowing pink accents on dark translucent panels. Make the primary action loud and fun. Use only original artwork (no game logos, characters or screenshots) and keep text readable over the gradients.',
} as const

export type StyleId = keyof typeof PROMPTS
