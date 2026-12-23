export const WIDGET_STYLES = /* css */ `
:host {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  user-select: none;
  -webkit-user-select: none;
  color: var(--cc-text, #262626);
}
:host([theme="dark"]) {
  --cc-panel-bg: #2b2d31; --cc-panel-border-hi: #4a4e57; --cc-panel-border-lo: #16171a;
  --cc-slot-bg: #3b3e45; --cc-slot-hover: #4e525c; --cc-slot-hi: #585c66; --cc-slot-lo: #1e2024;
  --cc-text: #eceef2; --cc-muted: #9ca3af; --cc-card-bg: #222428; --cc-btn-bg: #3b3e45; --cc-btn-hover: #4b4f58;
}
.cc-root {
  width: 100%; max-width: 404px; box-sizing: border-box;
  background: var(--cc-panel-bg, #c6c6c6); border: 3px solid #1b1b1b;
  box-shadow: inset 3px 3px 0 var(--cc-panel-border-hi, #ffffff), inset -3px -3px 0 var(--cc-panel-border-lo, #555555), 0 6px 20px rgba(0, 0, 0, 0.2);
  padding: 12px; border-radius: 4px; position: relative;
}
.cc-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; padding: 8px 10px; background: var(--cc-card-bg, #b4b4b4); border: 2px solid var(--cc-slot-lo, #555555); box-shadow: inset 2px 2px 0 rgba(0, 0, 0, 0.12); }
.cc-target-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; }
.cc-target-icon { width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; background: var(--cc-slot-bg, #8b8b8b); border-top: 2px solid var(--cc-slot-lo, #373737); border-left: 2px solid var(--cc-slot-lo, #373737); border-right: 2px solid var(--cc-slot-hi, #ffffff); border-bottom: 2px solid var(--cc-slot-hi, #ffffff); flex-shrink: 0; }
.cc-target-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cc-target-title { font-size: 13px; font-weight: 700; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cc-badges { display: flex; align-items: center; gap: 6px; font-size: 10px; color: var(--cc-muted, #4a4a4a); }
.cc-badge { padding: 1px 5px; border-radius: 2px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; background: #3d7a38; color: #ffffff; }
.cc-badge.medium { background: #c47d1a; }
.cc-badge.hard { background: #b83227; }
.cc-actions-bar { display: flex; gap: 4px; flex-shrink: 0; }
.cc-icon-btn { width: 28px; height: 28px; padding: 0; display: inline-flex; align-items: center; justify-content: center; background: var(--cc-btn-bg, #b8b8b8); color: var(--cc-text, #222222); border: 2px solid #222222; box-shadow: inset 2px 2px 0 rgba(255,255,255,0.45), inset -2px -2px 0 rgba(0,0,0,0.2); cursor: pointer; font-size: 13px; font-weight: 700; }
.cc-icon-btn:hover { background: var(--cc-btn-hover, #d0d0d0); }
.cc-workbench { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 10px 0 12px; }
.cc-grid-3x3 { display: grid; grid-template-columns: repeat(3, 44px); grid-template-rows: repeat(3, 44px); gap: 3px; }
.cc-arrow { font-size: 24px; font-weight: 900; color: var(--cc-muted, #555555); line-height: 1; }
.cc-slot { width: 44px; height: 44px; box-sizing: border-box; position: relative; display: flex; align-items: center; justify-content: center; background: var(--cc-slot-bg, #8b8b8b); border-top: 2px solid var(--cc-slot-lo, #373737); border-left: 2px solid var(--cc-slot-lo, #373737); border-right: 2px solid var(--cc-slot-hi, #ffffff); border-bottom: 2px solid var(--cc-slot-hi, #ffffff); cursor: pointer; touch-action: manipulation; }
.cc-slot:hover { background: var(--cc-slot-hover, #a0a0a0); }
.cc-slot.held { outline: 2px solid #facc15; outline-offset: -2px; background: rgba(250, 204, 21, 0.25); }
.cc-slot.drag-over { outline: 2px dashed #38bdf8; outline-offset: -2px; }
.cc-slot.output-slot { width: 54px; height: 54px; }
.cc-slot.output-slot.ready { background: rgba(74, 222, 128, 0.28); outline: 2px solid #22c55e; }
.cc-count { position: absolute; right: 2px; bottom: 1px; font-size: 11px; font-weight: 800; color: #ffffff; text-shadow: 1px 1px 0 #111111, -1px 0 0 #111111, 0 1px 0 #111111; pointer-events: none; line-height: 1; }
.cc-inv-label { display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: var(--cc-muted, #4a4a4a); margin-bottom: 5px; }
.cc-touch-toggle { font-size: 10px; padding: 2px 6px; background: var(--cc-btn-bg, #b8b8b8); color: var(--cc-text, #222222); border: 1px solid #373737; cursor: pointer; font-family: inherit; }
.cc-inventory { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 2px; }
.cc-inventory .cc-slot { width: 100%; aspect-ratio: 1 / 1; height: auto; }
.cc-inventory .cc-sprite { transform: scale(0.84); }
.cc-hint-strip { margin-top: 8px; padding: 5px 8px; font-size: 11px; background: rgba(0, 0, 0, 0.08); border-radius: 2px; color: var(--cc-text, #333333); }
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
`;
