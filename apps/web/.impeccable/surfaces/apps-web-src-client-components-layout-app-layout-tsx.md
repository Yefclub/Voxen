---
version: 1
slug: 'apps-web-src-client-components-layout-app-layout-tsx'
primary_target: 'apps/web/src/client/components/layout/app-layout.tsx'
related_targets:
  ['apps/web/src/client/components/layout/sidebar.tsx', 'apps/web/src/client/desktop-chrome.css']
---

# Desktop workspace — flat navigation frame

Mode: Operate. Build path: code-led, precise owner-requested shell replacement
inside the established Voxen identity. Inherited FORM seed: `386810c868ac3e64`.

## Direction

Retain the blue Light/Dark tokens, Newsreader/Bricolage/Inter typography, brand mark,
all authorized destinations and the approved phone navigation. Replace the
desktop inset content frame and topbar with the ordinary shadcn sidebar
composition: fixed header/actions, scrollable grouped menu, fixed footer.
The workspace touches its viewport edges. One vertical rule separates its
continuous reading ground from the sidebar. No floating page, rounded outer
frame, duplicate route heading or reserved desktop topbar.

Capture and search sit above the five workspace destinations. Up to three recently opened documents stay within reach for the current session. A disclosure groups account, provider and instance settings.

The sidebar collapses to icons, retaining labeled destinations and the same
toggle focus. Its footer owns appearance and the existing account menu. It
must not remount route content or discard a draft. Navigation remains readable
at 1280×720, 1536×900 and 2000×900; shorter heights scroll only its menu.

## Reference and first viewport

Owner explicitly requested shadcn sidebar standards. Inspected the official
sidebar documentation in the shared browser on 2026-11-15: the non-inset
`sidebar` variant, icon collapse, grouped content and account footer inform this
composition. No registry installation, foreign theme variables or additional
component library is necessary. Existing primitives retain native keyboard and
popover behavior.

The first viewport gives the page its full height and exposes the current
navigation destination without a second strip above the content. In chat,
preferences belong to the composer, with an unfilled centered plus action.

## Verification

Spec 231 governs scope. Required evidence includes desktop library, capture,
notes, reader, settings, administration, 2D/3D graph and chat; expanded/collapsed
sidebar, account/appearance menus, keyboard focus, hover and long names; both
appearances; retained phone drawer, bottom navigation and sheets. Own synthetic
QA data only. This is a shell composition change, not a new visual identity;
global tokens remain unchanged. DESIGN.md and its sidecar record the approved
desktop and chat changes through a targeted merge.

### Sidebar geometry and motion refinement — spec 233

THESIS: keep the continuous workspace and grouped navigation while correcting
collapsed control alignment. OWN-WORLD: preserve the existing blue tokens,
type and 264/64 px sidebar. STORY: an icon cell stays 44 px while labels fade,
the available-release region folds, and the workspace follows the same 200 ms
transition. FIRST VIEWPORT: capture, navigation, toggle and avatar share the
rail axis. FORM: incumbent refinement, `seed:386810c868ac3e64` inherited from the
approved direction; no new identity or composition.

Verification includes real transition samples and reversals, menu anchors,
short admin/user navigation, Light/Dark and both locales, retained phone
drawers, composer/attachment/source/scroll/progress feedback, and reduced
motion. CSS phone and density emulation do not establish physical-device
behavior or hardware frame rate. DESIGN.md and its sidecar remain applicable
without a new design-system merge.
