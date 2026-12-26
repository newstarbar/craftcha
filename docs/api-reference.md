# HTTP API Reference

Craftcha exposes four lightweight JSON endpoints. A machine-readable OpenAPI 3.1 specification is available at [`docs/openapi.yaml`](./openapi.yaml).

All `/v1/*` routes:
- Require `Content-Type: application/json` (except empty `POST /v1/captcha/challenge`).
- Enforce a `512 KiB` request body limit (`413 Payload Too Large`).
- Return `Cache-Control: no-store`.

---

## `GET /health`

Health check endpoint for Docker, Kubernetes, and load balancers.

**Response `200 OK`**:

```json
{
  "status": "ok",
  "service": "craftcha",
  "timestamp": "2026-12-26T00:00:00.000Z"
}
```

---

## `POST /v1/captcha/challenge`

Issues a new randomized multi-step crafting challenge.

**Request Body** (all fields optional; in production, `difficulty`, `hintMode`, and `targetItem` are governed by server policy):

```json
{
  "difficulty": "medium",
  "hintMode": "name",
  "locale": "en"
}
```

**Response `200 OK`**:

```json
{
  "challengeId": "chg_0123456789abcdef0123456789abcdef",
  "challengeToken": "chg_v2.<iv>.<ciphertext>",
  "expiresAt": 1766707380000,
  "difficulty": "medium",
  "hintMode": "name",
  "atlas": {
    "image": "data:image/png;base64,...",
    "tileSize": 32,
    "rects": { "t_a1b2": [0, 0], "t_c3d4": [32, 0] }
  },
  "target": { "token": "t_c3d4", "count": 1, "hintLabel": "Stone Pickaxe" },
  "inventory": [{ "slot": 0, "token": "t_a1b2", "count": 2 }],
  "previewSalt": "s_123456789abc",
  "previewMap": { "f8a1e2c3d4b5a697": { "token": "t_c3d4", "count": 1 } },
  "itemLabels": { "t_a1b2": "Oak Log", "t_c3d4": "Stone Pickaxe" }
}
```

---

## `POST /v1/captcha/verify`

Replays the client's recorded crafting actions through the deterministic conservation FSM, validates interaction evidence, and evaluates behavioral risk.

**Request Body**:

```json
{
  "challengeId": "chg_0123456789abcdef0123456789abcdef",
  "challengeToken": "chg_v2.<iv>.<ciphertext>",
  "inputMode": "mouse",
  "viewport": { "w": 1440, "h": 900, "dpr": 2 },
  "actions": [
    { "t": 420, "op": "MOVE", "from": "inv:0", "to": "grid:4", "qty": 1 },
    { "t": 810, "op": "CRAFT_TAKE", "to": "inv:0", "times": 1 }
  ],
  "telemetry": {
    "renderedAt": 1766707200000,
    "firstInteractMs": 390,
    "trustedRatio": 1,
    "slotHits": [
      { "slot": "inv:0", "rx": 0.42, "ry": 0.61, "t": 410, "source": "pointer" },
      { "slot": "output", "rx": 0.53, "ry": 0.48, "t": 805, "source": "pointer" }
    ],
    "pointerTrack": [[390, 120, 240, 0], [16, 14, -8, 1], [16, 10, -4, 2]]
  }
}
```

**Responses**:

- **Passed (`200 OK`)**: `{ "status": "passed", "passToken": "mcc_v2.<43-char-base64url>", "expiresIn": 120 }`
- **Escalated (`200 OK`)**: `{ "status": "escalate", "reason": "risk_elevated", "nextChallenge": { ... } }`
- **Failed (`200 OK` / `400` / `429`)**: `{ "status": "failed", "errorCode": "INVALID_SEQUENCE" | "TARGET_NOT_CRAFTED" | "RISK_REJECTED" | "EXPIRED" | "ALREADY_USED" | "INVALID_TOKEN" | "RATE_LIMITED", "message": "..." }`

---

## `POST /v1/captcha/siteverify`

Called **only from your business backend** to validate and atomically consume a one-use `passToken`.

**Request Body**:

```json
{
  "secret": "YOUR_PRIVATE_CRAFTCHA_SECRET",
  "token": "mcc_v2.<43-char-base64url>",
  "remoteIp": "198.51.100.10"
}
```

**Response `200 OK`**:

```json
{
  "success": true,
  "challengeTs": "2026-12-26T00:00:00.000Z",
  "riskScore": 12,
  "errorCodes": []
}
```

**Error Codes on Failure (`success: false`)**:
- `invalid-request` — Malformed JSON payload
- `invalid-input-secret` — Missing or mismatched `CRAFTCHA_SECRET`
- `missing-input-response` — Empty token
- `invalid-input-response` — Token format invalid
- `timeout-or-duplicate` — Token expired, unknown, or already redeemed
