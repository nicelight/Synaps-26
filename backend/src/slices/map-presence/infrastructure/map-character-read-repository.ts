import type {
  MapCharactersReadRepository,
  MapViewportQuery,
  ViewportCharacterCandidate
} from "../application/viewport-character-query.js";

export function createInMemoryMapCharactersReadRepository(
  candidates: readonly ViewportCharacterCandidate[]
): MapCharactersReadRepository {
  return {
    findViewportCharacterCandidates(_query: MapViewportQuery): readonly ViewportCharacterCandidate[] {
      return candidates;
    }
  };
}
