# Responsive Design Specification

## Breakpoints

| Name | Width | Target |
|------|-------|--------|
| Mobile | < 640px | Phone in portrait |
| Tablet | 640px – 1023px | Phone landscape, small tablet |
| Desktop | ≥ 1024px | Laptop, desktop |

Mobile-first: base styles target mobile, `@media (min-width: 640px)` adds tablet, `@media (min-width: 1024px)` adds desktop.

## Layout

### Homepage

| Element | Mobile | Tablet | Desktop |
|---------|--------|--------|---------|
| Hero | Full-width, centered text, stacked CTA | Same, wider padding | 2-column: text left, code preview right |
| Challenge teaser | Full-width card | 2-column grid | 3-column grid |
| Categories | Horizontal scroll | 2-column grid | 4-column grid |
| How it works | Vertical stack | 2-column | 3-column |
| Leaderboard preview | 5 rows, full width | 5 rows, 2 columns | 10 rows, side panel |
| Footer | Stacked links | 3 columns | 4 columns |

### Challenge Page

| Element | Mobile | Tablet | Desktop |
|---------|--------|--------|---------|
| Challenge panel | Full-width, scrollable | Full-width, fixed height | Left 60% (code), Right 40% (options) |
| Code block | Horizontal scroll | Horizontal scroll | Fits width (responsive font) |
| Options | Full-width buttons | Full-width buttons | Right panel, stacked buttons |
| Submit button | Fixed bottom (sticky) | Fixed bottom | Inline below options |
| Result overlay | Full-screen modal | Full-screen modal | Inline expansion |

### Profile Page

| Element | Mobile | Tablet | Desktop |
|---------|--------|--------|---------|
| Avatar + stats | Stacked | Inline | Inline with avatar |
| Category breakdown | List | 2-column grid | 3-column grid |
| Recent attempts | Full-width list | Full-width list | 2-column layout |

### Leaderboard

| Element | Mobile | Tablet | Desktop |
|---------|--------|--------|---------|
| Tab bar | Scrollable horizontal | Fixed tabs | Fixed tabs |
| Table | 3 columns (rank, name, score) | 4 columns (+ streak) | 5 columns (+ accuracy) |
| Rows | 10 | 20 | 50 |

### Admin

| Element | Mobile | Tablet | Desktop |
|---------|--------|--------|---------|
| Sidebar nav | Hamburger menu | Collapsible | Fixed left panel |
| Content area | Full-width | Full-width | Right of sidebar |
| Challenge editor | Simplified form | Full form | Full form + preview side |

## Typography

| Element | Mobile | Desktop |
|---------|--------|---------|
| Body | 14px / 1.5 | 16px / 1.5 |
| Code | 12px / 1.4 | 14px / 1.4 |
| H1 | 24px | 36px |
| H2 | 20px | 28px |
| H3 | 16px | 20px |

## Touch Targets

- Minimum 44px × 44px for all interactive elements on mobile
- Minimum 32px × 32px on desktop
- Buttons: 48px height on mobile, 40px on desktop

## Safe Areas

- Account for notch (env(safe-area-inset-*))
- Bottom sticky buttons above home indicator (env(safe-area-inset-bottom))

## Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

## Color Contrast

- All text meets WCAG AA (4.5:1 for normal text, 3:1 for large text)
- Code syntax highlighting tested for contrast
- Focus indicators: 2px solid accent, 2px offset
