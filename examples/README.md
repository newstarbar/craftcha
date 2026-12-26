# Craftcha Integration Examples

Ready-to-adapt templates showing how to embed **Craftcha** across popular frontend and backend stacks:

| Example | Path | Stack |
| :--- | :--- | :--- |
| **Plain HTML (No Bundler)** | [`vanilla-html/index.html`](./vanilla-html/index.html) | Standalone IIFE browser bundle (`craftcha-widget.iife.js`) + standard `<form>` |
| **Node.js HTTP / Express** | [`node-express/server.mjs`](./node-express/server.mjs) | `createCraftchaNodeHandler` + `verifyCraftchaToken` full-stack server |
| **Next.js App Router** | [`nextjs-app-router/route.ts`](./nextjs-app-router/route.ts) | `createCraftchaFetchHandler` + `@craftcha/server/client` |
| **React + TypeScript** | [`react-form/LoginForm.tsx`](./react-form/LoginForm.tsx) | `@craftcha/widget` + `@craftcha/widget/jsx` typed component & ref |

> [!TIP]
> Before running `node-express/server.mjs` inside this monorepo, run `pnpm build:packages` from the repository root.
