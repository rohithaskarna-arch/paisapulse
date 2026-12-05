import fs from "node:fs";
import { databasePath } from "./db-utils";
import { prepareAndSeed } from "./db-utils";

const file = databasePath();
for (const suffix of ["", "-wal", "-shm"]) {
  const target = `${file}${suffix}`;
  if (fs.existsSync(target)) {
    fs.rmSync(target);
    console.log(`Removed ${target}`);
  }
}

const result = prepareAndSeed(true);
console.log(`Recreated and seeded ${result.file}`);
console.log("Demo login: demo@paisapulse.in / Demo@1234");
