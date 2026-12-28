# Spec 236 — Task hierarchy across the Voxen workspace

## Context

The owner requested one design PR covering the full application. The existing
green surfaces obscure context, actions and feedback. The first task is finding
and reading saved material, with capture always close. This amends the visual
treatment in specs 225, 226 and 233 while preserving the Voxen identity.

## Requirements

### Ubiquitous

- Voxen shall distinguish navigation, reading areas, fields, selections and
  completed actions in both Light and Dark. The folded symbol stays recognizable.
  Semantic accent roles shall distinguish primary actions from success.
- The workspace shall put the most common task first, group related controls,
  keep alternatives quieter, and disclose advanced or destructive actions
  separately. Keep familiar navigation, URLs, role boundaries, locale, theme
  preferences, the phone bottom bar, desktop collapse and focus restoration.
- The interface shall support English and Brazilian Portuguese, visible keyboard
  focus, text contrast of at least 4.5:1 for ordinary copy, 44 CSS pixel touch
  targets for primary actions and no page overflow at 320 CSS pixels.
- The library shall emphasize titles, sources, search matches and navigation to
  the reader. It shall avoid repeated capture destinations in desktop chrome
  and prioritize reading over processing metadata.

### Event-driven

- When someone searches, submits or saves, the originating control shall give
  local feedback within 400 ms without claiming remote work is complete.
- When someone adds their first item, the library shall lead to capture. When
  filters return no results, the user shall be able to clear the selection.
- When an operation needs several steps, the interface shall show the current
  step, available progress and next action. Capture completion shall lead to
  the document and retain background history.
- When a provider is configured, users shall see its status before choosing
  whether to edit credentials. Configuring providers shall retain role controls.

### State-driven

- While reading or writing, the current document, note or conversation shall
  take priority over secondary controls. Navigation, progress and editing
  affordances shall remain accessible with mobile keyboards and narrow screens.
- While reduced motion is preferred, decorative transitions shall be suppressed
  and state changes shall remain understandable.

### Optional

- Where a cover is absent, use a local source-specific visual without invented
  article imagery. Where enabled by the user, a completion cue may accompany
  visual feedback. No audio shall be required to understand a state change.

### Unwanted behavior

- If an operation fails, feedback shall appear next to an available recovery
  action and preserve relevant input. No automatic submission of shared links.
- If screen space is limited, secondary controls shall wrap or move to a
  disclosure without losing their keyboard, mouse or touch path.

## Acceptance

- [x] Render representative desktop and phone journeys with isolated fixtures.
- [x] Exercise the library, capture, provider settings, reading and navigation,
      including empty states, retries, both appearances and reduced motion.
- [x] Keep authorization, data, model choices and backend contracts intact.
- [x] Verify the web tests, formatting, types and build.

Obtain independent approval of the committed diff before publishing.

## Out of scope

Changes to AI models, billing, business logic, data migrations, new remote
media dependencies and production data for design testing.
