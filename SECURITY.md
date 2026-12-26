# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :---: |
| `0.1.x` (`main`) | Yes |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues, discussions, or pull requests.

Instead, report vulnerabilities privately via **[GitHub Security Advisories](https://github.com/newstarbar/craftcha/security/advisories/new)** so maintainers can triage, validate, and prepare a coordinated fix before public disclosure.

Please include:
- The affected package(s) or deployment component (`@craftcha/core`, `@craftcha/server`, `@craftcha/widget`, `@craftcha/assets-default`, or `apps/server-standalone`).
- A clear description of the impact and minimal reproduction steps or proof-of-concept.
- Any relevant configuration (e.g. `stateful` vs `stateless` mode, reverse proxy setup, custom adapters).

### Response Targets

- **Acknowledgement**: within 3 business days.
- **Triage & Assessment**: within 7 business days.
- **Coordinated Disclosure**: once a patch is verified and released.

## Security Model & Production Hardening

Before deploying Craftcha in production, review the **[Production Security & Deployment Guide](./docs/security.md)** carefully. Key invariants:

1. **Never expose `CRAFTCHA_SECRET` or `CRAFTCHA_CHALLENGE_KEY`** to browsers, widgets, or static frontends.
2. **Always redeem pass tokens once** from your business backend via `POST /v1/captcha/siteverify` (or `@craftcha/server/client`) before performing the protected action.
3. **Never treat the static Playground as a trust boundary**: the local browser demo runs the engine client-side for evaluation only.
4. **Use an atomic shared store in multi-instance production** (e.g. Redis 6.2+ with atomic `GETDEL` and `SET NX PX`) and explicit non-wildcard CORS origins.
5. **Pair CAPTCHA with defense-in-depth**: consistent client-reported input history is not proof of human identity; pair Craftcha with authentication, authorization, abuse limits, and accessibility fallbacks.
