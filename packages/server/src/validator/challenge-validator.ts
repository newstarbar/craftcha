import {
  evaluateRisk,
  replayActions,
  type ReplayResult,
  type RiskReport,
  type VerifyErrorCode,
  type VerifyRequest,
} from '@craftcha/core';
import type { StoredChallenge } from '../cache/store.js';

export type ValidationOutcome =
  | { readonly kind: 'pass'; readonly replay: ReplayResult; readonly risk: RiskReport }
  | { readonly kind: 'escalate'; readonly replay: ReplayResult; readonly risk: RiskReport }
  | { readonly kind: 'reject'; readonly errorCode: VerifyErrorCode; readonly message: string; readonly replay?: ReplayResult; readonly risk?: RiskReport };

export class ChallengeValidator {
  public validate(record: StoredChallenge, req: VerifyRequest): ValidationOutcome {
    if (record.expiresAt <= Date.now()) return { kind: 'reject', errorCode: 'EXPIRED', message: 'Challenge has expired.' };
    if (!Array.isArray(req.actions) || req.actions.length === 0) {
      return { kind: 'reject', errorCode: 'INVALID_SEQUENCE', message: 'Action sequence cannot be empty.' };
    }
    const replay = replayActions(record.plan.initialInventory, req.actions, record.plan.targetItem, record.plan.targetCount);
    if (!replay.valid) return { kind: 'reject', errorCode: 'INVALID_SEQUENCE', message: replay.error ?? 'Illegal workbench action sequence.', replay };
    if (!replay.targetCrafted) return { kind: 'reject', errorCode: 'TARGET_NOT_CRAFTED', message: 'Target item was not crafted into inventory.', replay };

    const risk = evaluateRisk({ inputMode: req.inputMode, actions: req.actions, telemetry: req.telemetry });
    if (risk.decision === 'reject') {
      return { kind: 'reject', errorCode: 'RISK_REJECTED', message: `Behavioral risk score too high (${risk.riskScore}/100).`, replay, risk };
    }
    if (risk.decision === 'escalate') {
      if (record.escalationLevel >= 1) {
        return { kind: 'reject', errorCode: 'RISK_REJECTED', message: `Escalated challenge still flagged with elevated risk (${risk.riskScore}/100).`, replay, risk };
      }
      return { kind: 'escalate', replay, risk };
    }
    return { kind: 'pass', replay, risk };
  }
}
