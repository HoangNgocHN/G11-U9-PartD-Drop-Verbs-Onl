/**
 * CONFIG.JS - Verb Drop Zone
 * =============================
 * Colors, timings, game rules. Adjust here to re-theme without touching logic.
 * Palette = Winter Wonderland (light theme, extracted from Christmas scene).
 */

const CONFIG = {
  // ── Game rules ──
  game: {
    shuffleQuestions: false,   // if true: random order each game
    commitMode: 'teacher',     // 'teacher' = wait for teacher Next; 'auto' = auto-advance on correct
    allowReDrag: true          // HS có thể drag chip khác để đổi ý trước khi teacher commit
  },

  // ── Colors (light winter palette) ──
  ui: {
    // Backgrounds
    bgGradientTop:    '#d8e8f2',
    bgGradientBottom: '#f0f4f8',
    cardSurface:      '#ffffff',
    cardSoft:         '#f5f8fb',
    cardAlt:          '#e4eef6',

    // Text
    textPrimary:      '#2e4a6b',
    textBody:         '#4a6583',
    textMuted:        '#8aa0b8',

    // Accents
    primaryRed:       '#c43a3a',    // house red — CTA
    primaryRedHover:  '#a83232',
    goldSelected:     '#f5c859',    // window lights — chip active
    goldTint:         '#fff3d6',

    // Feedback
    correctGreen:     '#2d7a4f',    // pine tree
    correctTint:      '#d9edd6',
    wrongRed:         '#d43a3a',    // scarf red
    wrongTint:        '#fadcdc',
    warning:          '#ff8b3d',    // carrot nose

    // Borders
    borderNormal:     '#c8d8e8',    // snow edge
    borderHover:      '#f5c859',
    borderPlaced:     '#2d7a4f'
  },

  // ── Timings (ms) ──
  timing: {
    chipSnapDuration: 300,
    chipReturnDuration: 350,
    blankPulseDuration: 1800,
    dropFeedbackDuration: 500
  }
};
