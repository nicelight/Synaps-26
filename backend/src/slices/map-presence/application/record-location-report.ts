import {
  canAuthorizeExactAction,
  decideLocationReport,
  type LocationDecision,
  type LocationDecisionPolicy,
  type LocationReportInput
} from "../domain/location-decision.js";

export interface RecordLocationReportCommand extends LocationReportInput {
  readonly characterId: string;
  readonly policy: LocationDecisionPolicy;
}

export interface RecordLocationReportResult {
  readonly characterId: string;
  readonly decision: LocationDecision;
  readonly exactActionsAuthorized: boolean;
}

export function recordLocationReport(command: RecordLocationReportCommand): RecordLocationReportResult {
  const decision = decideLocationReport(command, command.policy);
  return {
    characterId: command.characterId,
    decision,
    exactActionsAuthorized: canAuthorizeExactAction({
      locationState: decision.locationState,
      verifiedLocation: decision.verifiedLocation,
      now: command.receivedAt,
      policy: command.policy
    })
  };
}
