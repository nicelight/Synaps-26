export interface SqlMigration {
  readonly id: string;
  readonly description: string;
  readonly owningSlices: readonly string[];
  readonly up: readonly string[];
  readonly down: readonly string[];
}
