export const WIDGET_STYLES = /* css */ `
.cc-slot:focus-visible { outline: 3px solid var(--cc-text, #262626); outline-offset: 2px; }
:host {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  user-select: none;
  -webkit-user-select: none;
  color: var(--cc-text, #262626);
}
:host([theme="dark"]) {
  --cc-panel-bg: #2b2d31; --cc-panel-border-hi: #4a4e57; --cc-panel-border-lo: #16171a;
  --cc-slot-bg: #3b3e45; --cc-slot-hover: rgba(255, 255, 255, 0.22); --cc-slot-hi: #585c66; --cc-slot-lo: #1e2024;
  --cc-text: #eceef2; --cc-muted: #9ca3af; --cc-card-bg: #222428; --cc-btn-bg: #3b3e45; --cc-btn-hover: #4b4f58;
}
@media (prefers-color-scheme: dark) {
  :host([theme="auto"]) {
    --cc-panel-bg: #2b2d31; --cc-panel-border-hi: #4a4e57; --cc-panel-border-lo: #16171a;
    --cc-slot-bg: #3b3e45; --cc-slot-hover: rgba(255, 255, 255, 0.22); --cc-slot-hi: #585c66; --cc-slot-lo: #1e2024;
    --cc-text: #eceef2; --cc-muted: #9ca3af; --cc-card-bg: #222428; --cc-btn-bg: #3b3e45; --cc-btn-hover: #4b4f58;
  }
}
.cc-root {
  width: 100%; max-width: 420px; box-sizing: border-box;
  background: var(--cc-panel-bg, #c6c6c6); border: 3px solid #1b1b1b;
  box-shadow: inset 3px 3px 0 var(--cc-panel-border-hi, #ffffff), inset -3px -3px 0 var(--cc-panel-border-lo, #555555), 0 6px 20px rgba(0, 0, 0, 0.2);
  padding: 12px; border-radius: 4px; position: relative; outline: none;
}
.cc-root.has-cursor-stack { cursor: grabbing; }
.cc-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; padding: 8px 10px; background: var(--cc-card-bg, #b4b4b4); border: 2px solid var(--cc-slot-lo, #555555); box-shadow: inset 2px 2px 0 rgba(0, 0, 0, 0.12); }
.cc-target-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; }
.cc-target-icon { width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; background: var(--cc-slot-bg, #8b8b8b); border-top: 2px solid var(--cc-slot-lo, #373737); border-left: 2px solid var(--cc-slot-lo, #373737); border-right: 2px solid var(--cc-slot-hi, #ffffff); border-bottom: 2px solid var(--cc-slot-hi, #ffffff); flex-shrink: 0; }
.cc-target-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cc-target-title { font-size: 13px; font-weight: 700; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cc-badges { display: flex; align-items: center; gap: 6px; font-size: 10px; color: var(--cc-muted, #4a4a4a); }
.cc-badge { padding: 1px 5px; border-radius: 2px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; background: #3d7a38; color: #ffffff; }
.cc-badge.medium { background: #c47d1a; }
.cc-badge.hard { background: #b83227; }
.cc-device-pill { padding: 1px 5px; border-radius: 2px; background: rgba(0, 0, 0, 0.12); font-weight: 700; }
.cc-actions-bar { display: flex; gap: 4px; flex-shrink: 0; }
.cc-icon-btn { width: 28px; height: 28px; padding: 0; display: inline-flex; align-items: center; justify-content: center; background: var(--cc-btn-bg, #b8b8b8); color: var(--cc-text, #222222); border: 2px solid #222222; box-shadow: inset 2px 2px 0 rgba(255,255,255,0.45), inset -2px -2px 0 rgba(0,0,0,0.2); cursor: pointer; font-size: 13px; font-weight: 700; }
.cc-icon-btn:hover { background: var(--cc-btn-hover, #d0d0d0); }
.cc-workbench { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 10px 0 12px; }
.cc-grid-3x3 { display: grid; grid-template-columns: repeat(3, 44px); grid-template-rows: repeat(3, 44px); gap: 3px; }
.cc-arrow { font-size: 24px; font-weight: 900; color: var(--cc-muted, #555555); line-height: 1; }
.cc-slot { width: 44px; height: 44px; box-sizing: border-box; position: relative; display: flex; align-items: center; justify-content: center; background: var(--cc-slot-bg, #8b8b8b); border-top: 2px solid var(--cc-slot-lo, #373737); border-left: 2px solid var(--cc-slot-lo, #373737); border-right: 2px solid var(--cc-slot-hi, #ffffff); border-bottom: 2px solid var(--cc-slot-hi, #ffffff); cursor: pointer; touch-action: manipulation; }
.cc-slot:hover::after { content: ''; position: absolute; inset: 0; background: var(--cc-slot-hover, rgba(255, 255, 255, 0.35)); pointer-events: none; }
.cc-slot.held-mobile { outline: 2px solid #facc15; outline-offset: -2px; background: rgba(250, 204, 21, 0.25); }
.cc-slot.drag-over::after { content: ''; position: absolute; inset: 0; background: rgba(255, 255, 255, 0.42); pointer-events: none; }
.cc-slot.output-slot { width: 54px; height: 54px; }
.cc-slot.output-slot.ready { background: rgba(74, 222, 128, 0.24); outline: 2px solid #22c55e; }
.cc-sprite { pointer-events: none; }
.cc-count { position: absolute; right: 2px; bottom: 1px; font-size: 11px; font-weight: 800; color: #ffffff; text-shadow: 1px 1px 0 #111111, -1px 0 0 #111111, 0 1px 0 #111111; pointer-events: none; line-height: 1; z-index: 2; }
.cc-count.preview-add { color: #fef08a; }
.cc-hotbar-num { position: absolute; left: 2px; top: 1px; font-size: 8px; font-weight: 700; color: rgba(255, 255, 255, 0.45); pointer-events: none; line-height: 1; }
.cc-cursor-stack { position: fixed; left: 0; top: 0; width: 36px; height: 36px; pointer-events: none; z-index: 9999; display: flex; align-items: center; justify-content: center; will-change: transform; filter: drop-shadow(2px 3px 2px rgba(0, 0, 0, 0.45)); }
.cc-cursor-stack.hidden { display: none; }
.cc-inv-label { display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: var(--cc-muted, #4a4a4a); margin-bottom: 5px; }
.cc-touch-toggle { font-size: 10px; padding: 2px 6px; background: var(--cc-btn-bg, #b8b8b8); color: var(--cc-text, #222222); border: 1px solid #373737; cursor: pointer; font-family: inherit; }
.cc-inventory { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 2px; }
.cc-inventory .cc-slot { width: 100%; aspect-ratio: 1 / 1; height: auto; }
.cc-root.mode-mobile .cc-grid-3x3 { grid-template-columns: repeat(3, 50px); grid-template-rows: repeat(3, 50px); gap: 4px; }
.cc-root.mode-mobile .cc-grid-3x3 .cc-slot { width: 50px; height: 50px; }
.cc-hint-strip { margin-top: 8px; padding: 5px 8px; font-size: 11px; background: rgba(0, 0, 0, 0.08); border-radius: 2px; color: var(--cc-text, #333333); line-height: 1.45; }
.cc-footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(0, 0, 0, 0.15); font-size: 11px; }
.cc-status { display: flex; align-items: center; gap: 6px; min-width: 0; font-weight: 600; }
.cc-status.passed { color: #15803d; }
.cc-status.error { color: #b91c1c; }
.cc-status.escalated { color: #b45309; }
:host([theme="dark"]) .cc-status.passed { color: #4ade80; }
:host([theme="dark"]) .cc-status.error { color: #f87171; }
:host([theme="dark"]) .cc-status.escalated { color: #fbbf24; }
.cc-brand { font-size: 10px; font-weight: 700; letter-spacing: 0.05em; opacity: 0.65; flex-shrink: 0; }
.cc-verify-btn { padding: 4px 10px; font-size: 11px; font-weight: 700; font-family: inherit; background: #3d7a38; color: #ffffff; border: 2px solid #1b3d19; cursor: pointer; box-shadow: inset 1px 1px 0 rgba(255,255,255,0.35); }
.cc-verify-btn:hover { background: #4b9444; }

/* ─── Lifecycle Animations & State Overlays ───────────────────────────── */
@keyframes cc-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes cc-content-enter {
  from { opacity: 0.35; transform: translateY(4px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes cc-pop-in {
  0% { opacity: 0; transform: scale(0.55); }
  65% { opacity: 1; transform: scale(1.08); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes cc-shake {
  0%, 100% { transform: translateX(0); }
  16% { transform: translateX(-7px); }
  32% { transform: translateX(6px); }
  48% { transform: translateX(-5px); }
  64% { transform: translateX(4px); }
  80% { transform: translateX(-2px); }
}
@keyframes cc-grid-pulse {
  0%, 100% { opacity: 0.25; transform: scale(0.82); }
  45% { opacity: 1; transform: scale(1); }
}
@keyframes cc-check-draw {
  from { stroke-dashoffset: 38; }
  to { stroke-dashoffset: 0; }
}
@keyframes cc-cross-draw {
  from { stroke-dashoffset: 28; }
  to { stroke-dashoffset: 0; }
}
@keyframes cc-sparkle {
  0% { opacity: 0; transform: translate(0, 0) scale(0.4); }
  30% { opacity: 1; transform: translate(var(--sx), var(--sy)) scale(1.1); }
  100% { opacity: 0; transform: translate(calc(var(--sx) * 1.45), calc(var(--sy) * 1.45)) scale(0.2); }
}
@keyframes cc-escalate-bounce {
  0%, 100% { transform: translateY(0); }
  45% { transform: translateY(-4px); }
}
@keyframes cc-progress-shrink {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}
@keyframes cc-shimmer {
  0% { background-position: -180px 0; }
  100% { background-position: 180px 0; }
}

.cc-root.cc-shake { animation: cc-shake 0.38s cubic-bezier(0.36, 0.07, 0.19, 0.97) both; }
.cc-root.cc-enter .cc-workbench,
.cc-root.cc-enter .cc-inventory { animation: cc-content-enter 0.24s ease-out both; }
.cc-slot.cc-skeleton {
  background-image: linear-gradient(110deg, var(--cc-slot-bg, #8b8b8b) 35%, rgba(255,255,255,0.22) 50%, var(--cc-slot-bg, #8b8b8b) 65%);
  background-size: 240px 100%;
  animation: cc-shimmer 1.15s linear infinite;
}

.cc-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 18px 20px;
  text-align: center;
  border-radius: 2px;
  background: rgba(198, 198, 198, 0.9);
  backdrop-filter: blur(2.5px);
  -webkit-backdrop-filter: blur(2.5px);
  animation: cc-fade-in 0.18s ease-out both;
}
:host([theme="dark"]) .cc-overlay {
  background: rgba(34, 36, 40, 0.92);
}

.cc-overlay-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  max-width: 310px;
  padding: 16px 20px;
  background: var(--cc-panel-bg, #d4d4d4);
  border: 2px solid #222222;
  box-shadow: inset 2px 2px 0 rgba(255,255,255,0.45), inset -2px -2px 0 rgba(0,0,0,0.22), 0 8px 24px rgba(0,0,0,0.22);
  border-radius: 3px;
  animation: cc-pop-in 0.26s cubic-bezier(0.22, 1, 0.36, 1) both;
}
:host([theme="dark"]) .cc-overlay-card {
  background: #2b2d31;
  border-color: #111214;
  box-shadow: inset 2px 2px 0 rgba(255,255,255,0.08), inset -2px -2px 0 rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.45);
}

.cc-pixel-loader {
  display: grid;
  grid-template-columns: repeat(3, 10px);
  grid-template-rows: repeat(3, 10px);
  gap: 3px;
  margin-bottom: 2px;
}
.cc-pixel-loader span {
  display: block;
  width: 10px;
  height: 10px;
  background: #555555;
  border: 1px solid rgba(0,0,0,0.35);
  box-shadow: inset 1px 1px 0 rgba(255,255,255,0.35);
  animation: cc-grid-pulse 1.05s ease-in-out infinite;
}
:host([theme="dark"]) .cc-pixel-loader span { background: #9ca3af; }
.cc-overlay.verifying .cc-pixel-loader span { background: #22c55e; }
.cc-pixel-loader span:nth-child(1) { animation-delay: 0.00s; }
.cc-pixel-loader span:nth-child(2) { animation-delay: 0.10s; }
.cc-pixel-loader span:nth-child(3) { animation-delay: 0.20s; }
.cc-pixel-loader span:nth-child(4) { animation-delay: 0.10s; }
.cc-pixel-loader span:nth-child(5) { animation-delay: 0.20s; }
.cc-pixel-loader span:nth-child(6) { animation-delay: 0.30s; }
.cc-pixel-loader span:nth-child(7) { animation-delay: 0.20s; }
.cc-pixel-loader span:nth-child(8) { animation-delay: 0.30s; }
.cc-pixel-loader span:nth-child(9) { animation-delay: 0.40s; }

.cc-outcome-icon-wrap {
  position: relative;
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cc-outcome-badge {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #1b1b1b;
  box-shadow: inset 2px 2px 0 rgba(255,255,255,0.4), inset -2px -2px 0 rgba(0,0,0,0.25);
  border-radius: 3px;
}
.cc-overlay.passed .cc-outcome-badge { background: #2e8b47; color: #ffffff; }
.cc-overlay.error .cc-outcome-badge { background: #b83227; color: #ffffff; }
.cc-overlay.escalated .cc-outcome-badge { background: #c47d1a; color: #ffffff; }

.cc-check-path {
  stroke-dasharray: 38;
  stroke-dashoffset: 38;
  animation: cc-check-draw 0.34s 0.12s cubic-bezier(0.25, 0.9, 0.35, 1) forwards;
}
.cc-cross-path-1 {
  stroke-dasharray: 28;
  stroke-dashoffset: 28;
  animation: cc-cross-draw 0.22s 0.08s ease-out forwards;
}
.cc-cross-path-2 {
  stroke-dasharray: 28;
  stroke-dashoffset: 28;
  animation: cc-cross-draw 0.22s 0.20s ease-out forwards;
}
.cc-escalate-svg { animation: cc-escalate-bounce 0.85s ease-in-out infinite; }

.cc-sparkle {
  position: absolute;
  width: 6px;
  height: 6px;
  background: #4ade80;
  border: 1px solid #14532d;
  pointer-events: none;
  animation: cc-sparkle 0.65s 0.15s ease-out forwards;
  opacity: 0;
}
.cc-sparkle:nth-child(2) { --sx: -28px; --sy: -20px; background: #86efac; }
.cc-sparkle:nth-child(3) { --sx: 28px; --sy: -22px; background: #fef08a; }
.cc-sparkle:nth-child(4) { --sx: -30px; --sy: 16px; background: #fef08a; }
.cc-sparkle:nth-child(5) { --sx: 30px; --sy: 18px; background: #4ade80; }
.cc-sparkle:nth-child(6) { --sx: 0px; --sy: -32px; background: #4ade80; }
.cc-sparkle:nth-child(7) { --sx: 0px; --sy: 30px; background: #86efac; }

.cc-overlay-title {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.3;
  color: var(--cc-text, #1f1f1f);
}
.cc-overlay.passed .cc-overlay-title { color: #15803d; }
.cc-overlay.error .cc-overlay-title { color: #b91c1c; }
.cc-overlay.escalated .cc-overlay-title { color: #b45309; }
:host([theme="dark"]) .cc-overlay.passed .cc-overlay-title { color: #4ade80; }
:host([theme="dark"]) .cc-overlay.error .cc-overlay-title { color: #f87171; }
:host([theme="dark"]) .cc-overlay.escalated .cc-overlay-title { color: #fbbf24; }

.cc-overlay-sub {
  font-size: 11px;
  line-height: 1.45;
  color: var(--cc-muted, #4a4a4a);
  word-break: break-word;
}
.cc-slow-hint {
  font-size: 10px;
  color: #b45309;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.35);
  padding: 3px 8px;
  border-radius: 2px;
  line-height: 1.4;
}
:host([theme="dark"]) .cc-slow-hint { color: #fbbf24; }

.cc-progress-track {
  width: 100%;
  height: 5px;
  background: rgba(0, 0, 0, 0.18);
  border: 1px solid rgba(0, 0, 0, 0.25);
  overflow: hidden;
  border-radius: 1px;
  margin-top: 2px;
}
.cc-progress-bar {
  width: 100%;
  height: 100%;
  background: #d97706;
  transform-origin: left center;
  animation: cc-progress-shrink 1.6s linear forwards;
}

.cc-overlay-btn {
  margin-top: 4px;
  padding: 5px 14px;
  font-size: 11px;
  font-weight: 700;
  font-family: inherit;
  background: var(--cc-btn-bg, #b8b8b8);
  color: var(--cc-text, #222222);
  border: 2px solid #222222;
  box-shadow: inset 2px 2px 0 rgba(255,255,255,0.4), inset -2px -2px 0 rgba(0,0,0,0.2);
  cursor: pointer;
}
.cc-overlay-btn:hover { background: var(--cc-btn-hover, #d0d0d0); }
.cc-overlay-btn.primary {
  background: #3d7a38;
  color: #ffffff;
  border-color: #1b3d19;
}
.cc-overlay-btn.primary:hover { background: #4b9444; }
.cc-overlay-btn.warn {
  background: #c47d1a;
  color: #ffffff;
  border-color: #6b3f07;
}
.cc-overlay-btn.warn:hover { background: #d98d24; }

/* ─── 1:1 Vanilla Minecraft Item Tooltip ──────────────────────────────── */
.cc-mc-tooltip {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 10000;
  pointer-events: none;
  padding: 4px 7px;
  background: rgba(16, 0, 16, 0.94);
  color: #ffffff;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.25;
  letter-spacing: 0.02em;
  white-space: nowrap;
  text-shadow: 2px 2px 0 #3f3f3f;
  border: 2px solid transparent;
  border-image: linear-gradient(180deg, rgba(80, 0, 255, 0.62) 0%, rgba(40, 0, 127, 0.62) 100%) 1;
  box-shadow:
    0 -2px 0 rgba(16, 0, 16, 0.94),
    0 2px 0 rgba(16, 0, 16, 0.94),
    -2px 0 0 rgba(16, 0, 16, 0.94),
    2px 0 0 rgba(16, 0, 16, 0.94);
  will-change: transform;
}
.cc-mc-tooltip.hidden { display: none; }

@media (prefers-color-scheme: dark) {
  :host([theme="auto"]) .cc-status.passed,
  :host([theme="auto"]) .cc-overlay.passed .cc-overlay-title { color: #4ade80; }
  :host([theme="auto"]) .cc-status.error,
  :host([theme="auto"]) .cc-overlay.error .cc-overlay-title { color: #f87171; }
  :host([theme="auto"]) .cc-status.escalated,
  :host([theme="auto"]) .cc-overlay.escalated .cc-overlay-title,
  :host([theme="auto"]) .cc-slow-hint { color: #fbbf24; }
  :host([theme="auto"]) .cc-overlay { background: rgba(34, 36, 40, 0.92); }
  :host([theme="auto"]) .cc-overlay-card {
    background: #2b2d31;
    border-color: #111214;
    box-shadow: inset 2px 2px 0 rgba(255,255,255,0.08), inset -2px -2px 0 rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.45);
  }
  :host([theme="auto"]) .cc-pixel-loader span { background: #9ca3af; }
}

@media (prefers-reduced-motion: reduce) {
  .cc-root.cc-shake,
  .cc-root.cc-enter .cc-workbench,
  .cc-root.cc-enter .cc-inventory,
  .cc-slot.cc-skeleton,
  .cc-overlay,
  .cc-overlay-card,
  .cc-pixel-loader span,
  .cc-check-path,
  .cc-cross-path-1,
  .cc-cross-path-2,
  .cc-escalate-svg,
  .cc-sparkle,
  .cc-progress-bar {
    animation: none !important;
    transition: none !important;
  }
  .cc-check-path,
  .cc-cross-path-1,
  .cc-cross-path-2 {
    stroke-dashoffset: 0;
  }
}
`;
