import type { CraftchaWidgetAttributes, CraftchaWidgetElement } from './craftcha-widget.js';

/**
 * JSX props for `<craftcha-widget>` across React 18/19, Preact, Solid, and generic JSX runtimes.
 *
 * Import `@craftcha/widget/jsx` once in your application (e.g. `src/env.d.ts` or your component)
 * to get full TypeScript autocomplete and type checking for `<craftcha-widget>`.
 */
export interface CraftchaWidgetJSXProps extends CraftchaWidgetAttributes {
  id?: string;
  class?: string;
  className?: string;
  style?: unknown;
  ref?: unknown;
  slot?: string;
  part?: string;
  tabIndex?: number;
  children?: unknown;
  [attr: `data-${string}`]: string | number | boolean | undefined;
  [attr: `aria-${string}`]: string | number | boolean | undefined;
}

declare global {
  // Generic JSX namespace (React 18, Preact, Solid, etc.)
  namespace JSX {
    interface IntrinsicElements {
      'craftcha-widget': CraftchaWidgetJSXProps & { ref?: { current: CraftchaWidgetElement | null } | ((el: CraftchaWidgetElement | null) => void) };
    }
  }
}

export {};
