import { readFile } from "node:fs/promises";
import { connect, initializeTraining, provision } from "../lib/access.ts";
const pool = connect();
try {
  if (process.argv[2] === "init-training") await initializeTraining(pool);
  else if (process.argv[2] === "upgrade-v3")
    await pool.query(await readFile("db/operations.sql", "utf8"));
  else if (process.argv[2] === "upgrade-v2")
    await pool.query(await readFile("db/packing.sql", "utf8"));
  else if (process.argv[2] === "add-user") {
    const [, , , role, username, email] = process.argv;
    const password = process.env.WMS_NEW_PASSWORD;
    if (!password) throw Error("Missing WMS_NEW_PASSWORD");
    await provision(pool, username, email, password, role);
  } else
    throw Error("Expected init-training, upgrade-v2, upgrade-v3 or add-user");
} finally {
  await pool.end();
}
