export const systemFamilySeed = {
  id: "00000000-0000-4000-8000-000000000009",
  name: "Государство",
  tag: "STATE",
  familyType: "state",
  color: "state",
  state: "active"
} as const;

export const familyFoundationSeedSql = [
  `INSERT INTO families (id, name, tag, family_type, color, state)
VALUES ('${systemFamilySeed.id}', '${systemFamilySeed.name}', '${systemFamilySeed.tag}', '${systemFamilySeed.familyType}', '${systemFamilySeed.color}', '${systemFamilySeed.state}')
ON CONFLICT (tag) DO UPDATE SET
  id = EXCLUDED.id,
  name = EXCLUDED.name,
  family_type = EXCLUDED.family_type,
  color = EXCLUDED.color,
  state = EXCLUDED.state,
  updated_at = now()
WHERE families.id IS DISTINCT FROM EXCLUDED.id
   OR families.name IS DISTINCT FROM EXCLUDED.name
   OR families.family_type IS DISTINCT FROM EXCLUDED.family_type
   OR families.color IS DISTINCT FROM EXCLUDED.color
   OR families.state IS DISTINCT FROM EXCLUDED.state`
] as const;
