import {
  evaluateRisk,
  replayActions,
  type ReplayResult,
  type RiskReport,
  type RiskThresholds,
  type VerifyErrorCode,
  type VerifyRequest,
} from '@craftcha/core';
import type { StoredChallenge } from '../cache/store.js';

import { validVerify } from './schema.js';
import { consistentEvidence } from './evidence.js';

export type ValidationOutcome =
  | { readonly kind: 'pass'; readonly replay: ReplayResult; readonly risk: RiskReport }
  | { readonly kind: 'escalate'; readonly replay: ReplayResult; readonly risk: RiskReport }
  | { readonly kind: 'reject'; readonly errorCode: VerifyErrorCode; readonly message: string; readonly replay?: ReplayResult; readonly risk?: RiskReport };

export interface ChallengeValidatorOptions {
  readonly riskThresholds?: RiskThresholds;
}

export class ChallengeValidator {
  private readonly riskThresholds?: RiskThresholds;

  constructor(options: ChallengeValidatorOptions = {}) {
    this.riskThresholds = options.riskThresholds;
  }

  public validate(record: StoredChallenge, req: VerifyRequest): ValidationOutcome {
    if (record.expiresAt <= Date.now()) return { kind: 'reject', errorCode: 'EXPIRED', message: 'Challenge has expired.' };
    if (!validVerify(req) || !consistentEvidence(record, req, Date.now())) return {
      kind: 'reject', errorCode: 'INVALID_SEQUENCE', message: 'Invalid or incomplete interaction data.'
    };
    const replay = replayActions(record.plan.initialInventory, req.actions, record.plan.targetItem, record.plan.targetCount);
    if (!replay.valid) return { kind: 'reject', errorCode: 'INVALID_SEQUENCE', message: 'Illegal workbench action sequence.', replay };
    if (!replay.targetCrafted) return { kind: 'reject', errorCode: 'TARGET_NOT_CRAFTED', message: 'Target item was not crafted into inventory.', replay };

    const risk = evaluateRisk({
      inputMode: req.inputMode,
      actions: req.actions,
      telemetry: req.telemetry,
      thresholds: this.riskThresholds,
    });
    if (risk.decision === 'reject') {
      return { kind: 'reject', errorCode: 'RISK_REJECTED', message: 'Verification was not accepted.', replay, risk };
    }
    if (risk.decision === 'escalate') {
      if (record.escalationLevel >= 1) {
        return { kind: 'reject', errorCode: 'RISK_REJECTED', message: 'Verification was not accepted.', replay, risk };
      }
      return { kind: 'escalate', replay, risk };
    }
    return { kind: 'pass', replay, risk };
  }
}
