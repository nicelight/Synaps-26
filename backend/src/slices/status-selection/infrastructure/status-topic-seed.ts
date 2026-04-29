import { mvpStatusPresets, mvpStatusTopics } from "../domain/status-catalog.js";

export const statusSelectionSeedSql = [
  `INSERT INTO status_topics (id, key, title, sort_order, is_active)
VALUES ${mvpStatusTopics.map((topic) => `('${topic.id}', '${topic.key}', '${topic.title}', ${topic.sortOrder}, ${topic.isActive})`).join(",\n")}
ON CONFLICT (key) DO UPDATE SET
  title = EXCLUDED.title,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active,
  updated_at = now()`,
  `INSERT INTO status_presets (id, topic_id, text, sort_order, is_active)
VALUES ${mvpStatusPresets.map((preset) => `('${preset.id}', '${preset.topicId}', '${preset.text}', ${preset.sortOrder}, ${preset.isActive})`).join(",\n")}
ON CONFLICT (id) DO UPDATE SET
  topic_id = EXCLUDED.topic_id,
  text = EXCLUDED.text,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active,
  updated_at = now()`
] as const;
