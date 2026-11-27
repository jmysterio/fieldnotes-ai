---
name: XR Fieldbook
description: Trips, stops and stories from Northeast Ohio rides, set as a park brochure.
colors:
  band: "#111111"
  paper: "#f3f1ea"
  panel-white: "#ffffff"
  rule: "#d8d4c8"
  muted: "#57534b"
  placeholder: "#77716a"
  band-hover: "#333333"
  route: "#c8102e"
  park: "#4f7a3a"
  water: "#2f6da3"
typography:
  display:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.55
  title:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.25
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
  tag:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    letterSpacing: "0.025em"
rounded:
  none: "0px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  gutter: "20px"
  lg: "24px"
  xl: "32px"
  gutter-wide: "40px"
components:
  button-primary:
    backgroundColor: "{colors.band}"
    textColor: "{colors.panel-white}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.band-hover}"
  button-secondary:
    backgroundColor: "{colors.panel-white}"
    textColor: "{colors.band}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.paper}"
  input:
    backgroundColor: "{colors.panel-white}"
    textColor: "{colors.band}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
  panel:
    backgroundColor: "{colors.panel-white}"
    rounded: "{rounded.none}"
    padding: "20px"
  title-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.panel-white}"
    typography: "{typography.display}"
    height: "120px"
  stop-marker:
    backgroundColor: "{colors.route}"
    textColor: "{colors.panel-white}"
    rounded: "{rounded.full}"
    size: "48px"
  saved-toast:
    backgroundColor: "{colors.park}"
    textColor: "{colors.panel-white}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  private-tag:
    textColor: "{colors.band}"
    typography: "{typography.tag}"
    rounded: "{rounded.none}"
    padding: "0 6px"
---

# Design System: XR Fieldbook

## Overview

**Creative North Star: "The Valley Park Brochure"**

Every page reads like a National Park Service brochure printed for the owner's own ride. A solid black title band sits across the top and carries the page title in heavy type. Under it, warm paper holds white panels edged with hairline rules. The one strong color is route red, and it belongs to the route: a vertical red line joining numbered red stop markers that tells the trip from top to bottom.

The system is light on purpose. Trips are planned at a laptop indoors and checked on a phone outdoors in daylight, so the paper ground and ink text hold up in sun. Density is moderate: lists are ruled rows rather than cards, forms sit in plain white panels, and nothing floats. One typeface, Public Sans, does all the work, set extra-bold for titles and regular for reading. Corners are square everywhere except the round stop markers, and icons are drawn lines at one stroke weight.

The build rejects the default grey card dashboard: no rounded tiles, no soft-shadow cards, no color-coded stat blocks.

**Key Characteristics:**
- Black title band (120px tall on a laptop) holding the page title and the main nav.
- Warm paper ground, white panels, hairline rules between rows.
- Route red reserved for the route line, stop markers and stop dots.
- One face, Public Sans, in two voices: extra-bold titles, regular text.
- Square corners; only stop markers are round.
- Line icons at a 2.25 stroke, square caps.

## Colors

A park brochure palette: ink black and warm paper, with three map colors that each keep a single job.

### Primary
- **Route Red** (`route`): the route line, the numbered stop markers on the trip page, the stop dots and connectors in the trips list, and the stop-number discs on a destination page. Nothing else. Errors, delete actions and warnings are not red.

### Secondary
- **Water Blue** (`water`): links, the focus outline (3px, offset 2px), text selection (white text on blue), the text caret, and the hover border on inputs. It is the color of "you can act here".

### Tertiary
- **Park Green** (`park`): the saved confirmation toast only. Green means a save went through.

### Neutral
- **Brochure Black** (`band`): the title band, all body text, input and button borders, the primary button fill, error-note borders, and the checkbox accent.
- **Warm Paper** (`paper`): the page ground and the secondary-button hover fill.
- **Panel White** (`panel-white`): panels, inputs, secondary buttons, and the hover fill of list rows.
- **Hairline Rule** (`rule`): 1px rules between list rows, panel borders, the line under the meta strip, disabled borders.
- **Field Note Grey** (`muted`): meta lines, dates, helper text, empty states.
- **Placeholder Grey** (`placeholder`): input placeholder text only.
- **Band Hover** (`band-hover`): primary button hover.

### Named Rules
**The Route Owns Red Rule.** Route red appears only where it draws the route: the line, the stop markers, the stop dots. Errors and destructive actions are set in ink (a 2px black border, black-fill hover), so red never reads as alarm.

**The One Job Per Map Color Rule.** Water blue is for links and focus, park green is for saved. Neither is used as decoration or as a second accent.

## Typography

**Display Font:** Public Sans (with system-ui, sans-serif), self-hosted by next/font.
**Body Font:** Public Sans.

**Character:** One government-plain sans in two voices. Extra-bold for anything that names a thing, regular for anything that explains it, the way a park brochure sets its headings and its paragraphs.

### Hierarchy
- **Display** (800, 3rem on laptop, 1.875rem on phone, 1.05, tight tracking, balanced wrap): the page title inside the black band. One per page.
- **Headline** (800, 1.125rem): section headings such as Route, Sources for these stops, Trip details, New trip.
- **Title** (800, 1.25rem, 1.25): stop names, trip and destination names in lists. Panel sub-headings use the same weight at body size.
- **Body** (400, 1rem, 1.5): text and inputs. Notes fields cap at 70ch.
- **Label** (600, 0.875rem): form labels, stacked above their field with a 6px gap. The All trips nav heading uses 700 in muted grey at this size.
- **Tag** (700, 0.75rem, uppercase, 0.025em tracking): the Private tag only.

Dates, counts, coordinates and stop numbers use tabular figures.

### Named Rules
**The Heavy Names Rule.** Names of things (trips, stops, destinations, sections) are extra-bold. Weight, not size or color, carries hierarchy below the band.

## Layout

Content sits in a centered column up to 1280px wide, with a 20px side gutter on the phone and 40px from 640px up. Main content starts 32px under the band.

The black band is 120px tall at 1024px and up, with the title bottom-aligned at left and the nav at right. Below 1024px the nav stacks above the title. A meta strip (date, stop count, place) can sit directly under the band, separated from the page by a hairline rule.

A destination page uses a two-column grid at 1024px: flexible content and a 380px aside holding the edit form. Trips and Destinations are one left-aligned column (max 56rem): a small "New trip" / "New destination" button at the top opens the create form (it starts open after a rejected save, and on Trips when there are no trips yet), then the list. Destinations groups places by trip in collapsible sections (newest trip open, the rest closed, "Not on a trip yet" last). The trip page uses three columns: All trips nav (240px), the route (flexible), and sources plus trip details (360px), with a 40px gap. On the phone every page collapses to one column with the main content first; on the trip page the route comes first, then sources and details, then the trip list.

Spacing steps are 8, 12, 16, 20, 24, 32 and 40px. Stops are spaced 24px apart; form fields 16px; panel padding 20px.

## Elevation & Depth

Flat. Depth comes from the black band against the paper and the white panels against the paper, with hairline rules doing the separating. There are no card shadows.

### Shadow Vocabulary
- **Toast lift** (`box-shadow: 0 8px 24px rgb(0 0 0 / 0.25)`): the saved toast, which floats at the bottom of the viewport. It is the only shadow in the system.

### Named Rules
**The Printed Page Rule.** Surfaces lie flat like a printed brochure. Only a transient message that floats above the page may cast a shadow.

## Shapes

Square corners on every rectangle: band, panels, inputs, buttons, notes, tags, toast and its icon chip. The only round shapes are the route's stop markers and stop dots. Borders are 1px (black on controls, rule grey on panels and rows), 2px for an error note, 3px for the current nav item's underline and the focus outline, and 4px for the route line and the paper ring around each stop marker.

## Components

### Buttons
Plain, square and firm, at least 44px tall.
- **Shape:** square (0px).
- **Primary:** brochure black fill, white bold text, 20px side padding. Hover to band hover grey. One per form: Add stop, Save trip, Create trip.
- **Secondary:** white fill, 1px black border, semibold black text, 12px side padding, 6px gap to a leading icon. Hover fills with paper. Disabled drops to a rule border and muted text. Icon-only variants (move up, move down) are 44px square.
- **Destructive:** the secondary button whose hover inverts to black fill and white text, behind a confirm checkbox. Never red.
- **Focus:** 3px water blue outline, offset 2px, on every control.

### Inputs / Fields
- **Style:** white fill, 1px black border, square, 10px by 12px padding, 16px text. Placeholder in placeholder grey.
- **Hover / Focus:** border turns water blue on hover; focus adds the global water blue outline; the caret is water blue.
- **Labels:** semibold 14px, stacked above the field.
- **Date fields:** native appearance removed, 44px minimum height, so iPhone Safari keeps them inside their panel.
- **Checkboxes:** 16px, black accent.

### Cards / Containers
- **Corner Style:** square.
- **Background:** panel white on paper.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px hairline rule.
- **Internal Padding:** 20px.
- **Lists:** not cards. Rows are separated by hairline rules top and bottom, and a row hovers to a white fill with its name underlined.

### Navigation
- **Main nav:** in the black band, bold white text. The current page carries a 3px white underline; the others sit at 75% white and go full white on hover. There is no sign-out control (single owner).
- **All trips nav (trip page):** a ruled list; the current trip is extra-bold, the others medium, each with a muted date and stop count beneath.

### Notes and Toast
- **Error note:** stays in place above the content. White fill, 2px black border, semibold text, with the line alert icon. Ink, not red.
- **Saved toast:** a park green bar fixed 16px from the bottom, up to 384px wide, bold white text, with the check icon in a white square chip. It rises in over 220ms (`cubic-bezier(0.16, 1, 0.3, 1)`), holds 2.5 seconds, then hides. No animation under reduced motion.

### Private Tag
A small square outline tag (1px black border, 12px bold uppercase) after a private place's name.

### Icons
Drawn line icons on a 24px grid, 2.25 stroke, square caps, current color: up, down, check, remove, external, alert. Controls always use these, never text glyphs.

### The Route (signature)
The trip's stops as a vertical route. Each stop is a 48px route red disc with its number in white extra-bold, ringed by 4px of paper so it reads as cut out of the line. A 4px route red line runs from each marker down to the next, stopping at the last stop. Beside each marker: the stop name (title, linked), the town and source count in muted grey, then the move and remove buttons. The primary action, Add stop, sits directly under the route.

Smaller echoes of the route carry it through the app: in the trips list, 24px numbered red dots joined by 2px red connectors (connectors hide on the phone); on a destination page, 32px numbered red discs mark which stop it is on each trip.

## Do's and Don'ts

### Do:
- **Do** open every signed-in page with the black title band and its heavy title.
- **Do** keep route red on the route: line, stop markers, stop dots.
- **Do** set errors and destructive actions in ink: a 2px black border, or a black-fill hover.
- **Do** use water blue for links, focus, selection and the caret, and park green only for the saved toast.
- **Do** separate list rows with hairline rules and put forms in white panels with 20px padding.
- **Do** keep controls at least 44px tall and use the line icon set for every icon.
- **Do** use tabular figures for dates, counts and stop numbers.

### Don't:
- **Don't** round the corners of panels, buttons, inputs or notes. Round shapes belong to the route.
- **Don't** add card shadows. The toast's lift is the only shadow.
- **Don't** use red for errors, warnings or delete.
- **Don't** build the grey card dashboard: rounded stat tiles, soft-shadow cards, color-coded blocks.
- **Don't** add a second typeface.
- **Don't** introduce a new accent color (a road-sign yellow is an open idea, not a token) until the owner asks.

## Open Items

- **Route map:** a future real map (for example Google Maps) belongs in the trip page's right column, above Sources. Today the route line is a schematic, not geography.
- **Road-sign yellow:** the owner may later want a yellow accent. Keep the current palette until asked.
