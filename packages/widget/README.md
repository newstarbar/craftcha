# @craftcha/widget

Framework-free `<craftcha-widget>` Web Component with Shadow DOM style isolation, 1:1 PC & touch crafting controls, keyboard accessibility, theming, and CDN browser bundles.

## Install

```bash
pnpm add @craftcha/widget
```

### CDN / Plain HTML (No Bundler Required)

```html
<script src="https://cdn.jsdelivr.net/npm/@craftcha/widget/dist/craftcha-widget.iife.js" defer></script>

<form action="/login" method="POST">
  <craftcha-widget
    endpoint="https://captcha.example.com"
    difficulty="medium"
    theme="auto"
    locale="en"
  ></craftcha-widget>
  <button type="submit">Sign In</button>
</form>
```

### ESM / React / TypeScript

```tsx
import '@craftcha/widget';
import '@craftcha/widget/jsx'; // Adds JSX types for <craftcha-widget>

export function LoginForm() {
  return (
    <form method="POST" action="/api/login">
      <craftcha-widget endpoint="https://captcha.example.com" theme="auto" locale="en" />
      <button type="submit">Continue</button>
    </form>
  );
}
```

### Subpath Exports

| Subpath | Purpose |
| :--- | :--- |
| `@craftcha/widget` | Full exports + auto-registers `<craftcha-widget>` |
| `@craftcha/widget/element` | Side-effect-free exports (SSR-safe, manual `registerCraftchaWidget()`) |
| `@craftcha/widget/jsx` | TypeScript JSX `IntrinsicElements` augmentation |
| `@craftcha/widget/browser` | Self-contained minified ESM bundle (zero external imports) |
| `@craftcha/widget/iife` | Self-contained minified IIFE bundle for classic `<script>` tags |

## Programmatic API

- Properties: `endpoint`, `mode`, `difficulty`, `hintMode`, `theme` (`light | dark | auto`), `locale` (`en | zh`), `targetItem`, `responseName`, `autoLoad`, `response`, `isVerified`, `status`
- Methods: `getResponse()`, `reset()`, `reload()`, `execute()`, `resetGrid()`, `setTransport()`
- Events: `craftcha:verified`, `craftcha:escalated`, `craftcha:error`, `craftcha:statechange`
- CSS Shadow Parts: `::part(root)`, `::part(header)`, `::part(workbench)`, `::part(grid)`, `::part(slot)`, `::part(output)`, `::part(inventory)`, `::part(footer)`, `::part(status)`, `::part(overlay)`, `::part(button)`

## Documentation & License

- [Widget API Reference](https://github.com/newstarbar/craftcha/blob/main/docs/widget-api.md)
- License: [MIT](./LICENSE)
