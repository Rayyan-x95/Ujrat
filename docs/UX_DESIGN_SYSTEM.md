# Ujrat UI system

Ujrat uses a warm paper canvas framed by the same confident cobalt and editorial typography as its public landing page. The signed-in workspace uses cobalt navigation and section headers, serif page titles, quiet white data surfaces, and blue primary actions. Content remains focused on client work rather than marketing decoration.

## Tokens

Semantic HSL tokens live in `frontend/src/app/styles/index.css`:

| Role | Value | Use |
|---|---|---|
| Background | `220 25% 98.4%` | Main application canvas |
| Surface | `220 20% 96%` | Sidebar and quiet group backgrounds |
| Raised surface | `220 16% 93%` | Hover and pressed surfaces |
| Card | white | Forms and distinct content blocks |
| Foreground | `222 22% 10%` | Main text |
| Muted foreground | `220 11% 42%` | Supporting labels and descriptions |
| Border | `220 16% 90.5%` | Control and panel boundaries |
| Primary | `221 82% 46%` | Main action, links and selection |
| Success | `145 70% 28%` | Settled and complete state only |
| Warning | `32 88% 36%` | Due-soon and attention states |
| Destructive | `0 72% 45%` | Errors and destructive actions |

Plus Jakarta Sans is self-hosted for body/UI text, Newsreader is the editorial display face, Inter handles tabular numbers, and JetBrains Mono is used selectively for identifiers. All fonts (including ₹ glyphs) are served locally. Source of truth: `frontend/src/app/styles/index.css`.

## Layout and interaction

- Use the cobalt reference palette for navigation and page entry points; keep long-form work areas light and readable.
- Use hairline borders and spacing before shadows. Keep controls and content surfaces at modest 8–12px radii.
- Keep one clear primary action per section. Secondary actions should read as links or neutral buttons.
- Use one restrained icon style. Reserve color for state or a meaningful workflow distinction.
- Keep gradients attached to a real workflow moment. Avoid grain, purple, glows, decorative blobs, and animated full-screen scroll scenes.
- Preserve routes, handlers, persisted settings, RLS boundaries, RPC calls, and lifecycle behavior during visual changes.
- Maintain AA contrast for normal text, visible keyboard focus, practical mobile targets, and reduced-motion support.
- Empty workspaces show a direct next step, not sample data that can be mistaken for a user's records.
