import { readFileSync } from "node:fs";
import { join } from "node:path";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

const host = process.env.DB_HOST ?? "127.0.0.1";
const port = Number(process.env.DB_PORT ?? 3306);
const user = process.env.DB_USER ?? "root";
const password = process.env.DB_PASSWORD ?? "";
const database = process.env.DB_NAME ?? "oxongames";

const root = join(import.meta.dirname, "../../..");
const schema = readFileSync(join(root, "database/schema.sql"), "utf8");

const connection = await mysql.createConnection({
  host,
  port,
  user,
  password,
  multipleStatements: true
});

await connection.query(schema);
await connection.changeUser({ database });

const adminHash = await bcrypt.hash("admin123", 10);

await connection.execute(
  `INSERT INTO profiles (email, password_hash, display_name, role, active)
   VALUES (?, ?, ?, 'admin', TRUE)
   ON DUPLICATE KEY UPDATE display_name = VALUES(display_name), role = VALUES(role), active = TRUE`,
  ["admin@oxon.local", adminHash, "Oxon Admin"]
);

await connection.execute(
  `INSERT INTO profiles (email, password_hash, display_name, role, active)
   VALUES (?, ?, ?, 'developer', TRUE)
   ON DUPLICATE KEY UPDATE display_name = VALUES(display_name), role = VALUES(role), active = TRUE`,
  ["dev@oxon.local", await bcrypt.hash("dev123", 10), "Demo Developer"]
);

await connection.execute(
  `INSERT INTO games (name, status, description)
   VALUES
    ('Runner Lab', 'Developing', 'Aktif prototip ve sprint takibi.'),
    ('Merge Garden', 'Phase 2', 'Marketing metrikleri izleniyor.')
   ON DUPLICATE KEY UPDATE name = name`
);

await connection.execute(
  `INSERT IGNORE INTO marketing_metrics
   (game_id, cpi, firebase_d1, firebase_d7, firebase_d30, ganalytics_d1, ganalytics_d7, ganalytics_d30, firebase_playtime, ganalytics_playtime, ltv)
   SELECT id, 0.42, 38.5, 15.2, 6.3, 37.1, 14.8, 6.0, 11.5, 10.9, 0.88 FROM games WHERE name = 'Merge Garden'`
);

await connection.execute(
  `INSERT IGNORE INTO tasks
   (game_id, assigned_profile_id, assigned_role, title, description, estimated_duration, deadline, status)
   SELECT g.id, p.id, p.role, 'Core loop polish', 'Ana döngü hissini iyileştir.', '2 gün', CURRENT_DATE + INTERVAL 3 DAY, 'Doing'
   FROM games g JOIN profiles p ON p.email = 'dev@oxon.local'
   WHERE g.name = 'Runner Lab'`
);

await connection.end();

console.log("Seed completed. Login: admin@oxon.local / admin123");
