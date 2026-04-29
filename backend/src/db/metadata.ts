export const databaseRoots = ["migrations", "seeds"] as const;

export type DatabaseRoot = (typeof databaseRoots)[number];
