# Widget API Reference (`@craftcha/widget`)

`<craftcha-widget>` is a framework-free Web Component with Shadow DOM style isolation, 1:1 PC crafting controls, touch & keyboard accessibility, and zero runtime external dependencies in its CDN browser bundles.

## Installation & Entry Points

| Import / URL | Behavior |
| :--- | :--- |
| `import '@craftcha/widget'` | Exports all classes/types and auto-registers `<craftcha-widget>` via `customElements.define`. |
| `import { CraftchaWidgetElement, registerCraftchaWidget } from '@craftcha/widget/element'` | Side-effect-free entry for SSR frameworks or registering under a custom tag name. |
| `import '@craftcha/widget/jsx'` | Adds TypeScript `JSX.IntrinsicElements` definitions for `<craftcha-widget>`. |
| `https://cdn.jsdelivr.net/npm/@craftcha/widget/dist/craftcha-widget.iife.js` | Self-contained minified IIFE bundle for classic `<script>` tags (attaches `window.CraftchaWidget`). |
| `https://cdn.jsdelivr.net/npm/@craftcha/widget/dist/craftcha-widget.esm.js` | Self-contained minified ESM bundle for `<script type="module">` with zero bare imports. |

---

## HTML Attributes & JS Properties

| HTML Attribute | JS Property | Values | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `endpoint` | `endpoint` | URL string | `""` | Base URL of your Craftcha server (required in `remote` mode). |
| `mode` | `mode` | `"remote"` \| `"local"` | `"remote"` | Remote HTTP server or custom injected `CraftchaTransport`. |
| `difficulty` | `difficulty` | `"easy"` \| `"medium"` \| `"hard"` | `"medium"` | Requested difficulty (server policy is authoritative in production). |
| `hint-mode` | `hintMode` | `"name"` \| `"recipe_hint"` \| `"icon_only"` | `"name"` | Target display style (server policy is authoritative in production). |
| `theme` | `theme` | `"light"` \| `"dark"` \| `"auto"` | `"light"` | Classic Light, Obsidian Dark, or OS `prefers-color-scheme` automatic mode. |
| `locale` | `locale` | `"en"` \| `"zh"` | `"zh"` | UI labels, tooltips, and accessibility announcements. |
| `target-item` | `targetItem` | Item ID | `""` | Optional item override for local testing/demos (ignored in production). |
| `response-name` | `responseName` | Field name | `"craftcha-response"` | Hidden `<input type="hidden">` field name injected into enclosing `<form>`. |
| `auto-load` | `autoLoad` | `"true"` \| `"false"` | `"true"` | Set `"false"` for lazy initialization (displays a "Start Verification" prompt until clicked or `.execute()` is called). |

### Read-Only State Properties

- `widget.response: string | null` — The current verified one-use `passToken`, or `null`.
- `widget.isVerified: boolean` — `true` when verification passed and a token is available.
- `widget.status: 'idle' | 'loading' | 'verifying' | 'passed' | 'error' | 'escalated'` — Current lifecycle state.

---

## Methods

| Method | Signature | Description |
| :--- | :--- | :--- |
| `getResponse()` | `() => string \| null` | Returns the current verified `passToken`, or `null`. |
| `reset()` | `() => Promise<void>` | Clears verification state and hidden input, then loads a fresh challenge. |
| `reload()` | `() => Promise<void>` | Fetches and renders a new challenge immediately. |
| `execute()` | `() => Promise<void>` | Loads a challenge if idle/errored, or submits verification if the target item is already crafted. |
| `resetGrid()` | `() => Promise<void>` | Returns all items on the 3×3 grid back to the inventory bar. |
| `setTransport()` | `(transport: CraftchaTransport) => void` | Injects a custom transport (e.g. `HttpCraftchaTransport` with custom headers/credentials, or a local engine). |
| `applyChallenge()` | `(challenge: ChallengeResponse) => void` | Hydrates the widget with a pre-fetched `ChallengeResponse`. |
| `getDebugSnapshot()` | `() => WidgetDebugSnapshot` | Returns current interaction & telemetry snapshot for local developer tooling. |

### Automatic Form Integration

When `<craftcha-widget>` is placed inside a `<form>`:
- Passing verification automatically creates/updates `<input type="hidden" name="craftcha-response" value="mcc_v2....">` (customizable via `response-name`).
- Calling `form.reset()` automatically clears the token and reloads a fresh challenge.
- Removing `<craftcha-widget>` from the DOM cleans up the form listener and injected hidden input.

### Custom HTTP Transport Options

```ts
import { HttpCraftchaTransport } from '@craftcha/widget';

const widget = document.querySelector('craftcha-widget')!;
widget.setTransport(
  new HttpCraftchaTransport('https://captcha.example.com', {
    credentials: 'same-origin',
    timeoutMs: 10_000,
    headers: { 'X-Client-App': 'checkout-web' },
  })
);
```

---

## DOM Events

All events bubble and cross Shadow DOM boundaries (`bubbles: true, composed: true`).

| Event Name | `event.detail` Type | When Fired |
| :--- | :--- | :--- |
| `craftcha:verified` | `{ passToken: string; expiresIn: number; debug?: ... }` | Verification passed and form token is ready. |
| `craftcha:escalated` | `{ reason: 'risk_elevated'; nextChallenge: ChallengeResponse; debug?: ... }` | Medium risk triggered a harder challenge. |
| `craftcha:error` | `{ error?: string; errorCode?: VerifyErrorCode; message?: string; debug?: ... }` | Verification rejected, expired, rate-limited, or network failure. |
| `craftcha:statechange` | `WidgetDebugSnapshot` | Interaction or lifecycle state changed (useful for HUDs and analytics). |

```ts
const widget = document.querySelector('craftcha-widget');
widget?.addEventListener('craftcha:verified', (event) => {
  // event is automatically typed when using TypeScript + @craftcha/widget
  console.log('Verified! Ready to submit form.');
});
```

---

## Styling & Theming

### CSS Custom Properties

Override any variable directly on `craftcha-widget`:

```css
craftcha-widget {
  --cc-panel-bg: #1e293b;
  --cc-panel-border-hi: #334155;
  --cc-panel-border-lo: #0f172a;
  --cc-slot-bg: #334155;
  --cc-slot-hover: rgba(255, 255, 255, 0.2);
  --cc-slot-hi: #475569;
  --cc-slot-lo: #0f172a;
  --cc-card-bg: #0f172a;
  --cc-text: #f8fafc;
  --cc-muted: #94a3b8;
  --cc-btn-bg: #334155;
  --cc-btn-hover: #475569;
}
```

### CSS Shadow Parts (`::part()`)

Target internal elements safely through Shadow DOM:

- `craftcha-widget::part(root)`
- `craftcha-widget::part(header)`
- `craftcha-widget::part(target)`
- `craftcha-widget::part(workbench)`
- `craftcha-widget::part(grid)`
- `craftcha-widget::part(slot)`
- `craftcha-widget::part(output)`
- `craftcha-widget::part(inventory)`
- `craftcha-widget::part(footer)`
- `craftcha-widget::part(status)`
- `craftcha-widget::part(overlay)`
- `craftcha-widget::part(button)`

---

## Accessibility & Content Security Policy (CSP)

- **Keyboard & Assistive Tech**: All slots and output controls support `Tab`, `Enter`, `Space`, descriptive `aria-label` announcements, and screen-reader-friendly status live regions (`role="status"`, `aria-live="polite"`, `role="alert"`).
- **Reduced Motion**: Automatically honors `@media (prefers-reduced-motion: reduce)`.
- **CSP Compatibility**: Sprite atlases are rendered via inline `data:image/png;base64,...` URIs; ensure `img-src 'self' data:` and `connect-src 'self' https://your-craftcha-endpoint` are permitted in your site's Content-Security-Policy.
