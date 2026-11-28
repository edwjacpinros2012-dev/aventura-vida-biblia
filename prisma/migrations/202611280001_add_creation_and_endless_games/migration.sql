-- Publica los dos módulos jugables que faltaban en el catálogo persistido.
-- Es idempotente: actualiza por slug y no elimina progreso ni sesiones existentes.
INSERT INTO "GameCategory" ("id", "name", "slug", "description", "icon", "sortOrder", "createdAt", "updatedAt")
VALUES
  ('cat-adventures', 'Aventuras', 'aventuras', 'Historias interactivas por capítulos.', '⌁', 4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-arcade', 'Arcade', 'arcade', 'Retos dinámicos y de exploración.', '↗', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "icon" = EXCLUDED."icon",
  "sortOrder" = EXCLUDED."sortOrder",
  "updatedAt" = CURRENT_TIMESTAMP;

WITH category_map AS (
  SELECT "id", "slug" FROM "GameCategory" WHERE "slug" IN ('aventuras', 'arcade')
)
INSERT INTO "Game" (
  "id", "slug", "name", "shortDescription", "description", "categoryId",
  "suggestedAgeMin", "suggestedAgeMax", "difficulty", "maxPoints", "xpReward",
  "gameType", "moduleKey", "status", "publishedAt", "featured", "createdAt", "updatedAt"
)
SELECT
  'game-creation-world', 'mundo-de-la-creacion', 'Mundo de la Creación 3D',
  'Explora el jardín y reúne las cuatro luces.',
  'Recorre un valle 3D, conversa con el guardián y recoge luces doradas.',
  category_map."id", 6, 13, 'INITIAL'::"Difficulty", 400, 120,
  'INTERNAL'::"GameType", 'creation-world', 'PUBLISHED'::"ContentStatus",
  CURRENT_TIMESTAMP, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM category_map WHERE category_map."slug" = 'aventuras'
UNION ALL
SELECT
  'game-block-fall-endless', 'bloques-sin-fin', 'Bloques sin fin',
  'Ordena piezas que caen y supera tu propio récord.',
  'Rompecabezas arcade de bloques con partidas interminables y dificultad progresiva.',
  category_map."id", 6, 13, 'EXPLORER'::"Difficulty", 5000, 180,
  'INTERNAL'::"GameType", 'block-fall-endless', 'PUBLISHED'::"ContentStatus",
  CURRENT_TIMESTAMP, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM category_map WHERE category_map."slug" = 'arcade'
ON CONFLICT ("slug") DO UPDATE SET
  "name" = EXCLUDED."name",
  "shortDescription" = EXCLUDED."shortDescription",
  "description" = EXCLUDED."description",
  "categoryId" = EXCLUDED."categoryId",
  "suggestedAgeMin" = EXCLUDED."suggestedAgeMin",
  "suggestedAgeMax" = EXCLUDED."suggestedAgeMax",
  "difficulty" = EXCLUDED."difficulty",
  "maxPoints" = EXCLUDED."maxPoints",
  "xpReward" = EXCLUDED."xpReward",
  "gameType" = EXCLUDED."gameType",
  "moduleKey" = EXCLUDED."moduleKey",
  "status" = EXCLUDED."status",
  "publishedAt" = EXCLUDED."publishedAt",
  "featured" = EXCLUDED."featured",
  "updatedAt" = CURRENT_TIMESTAMP;
