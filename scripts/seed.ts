import { prepareAndSeed } from "./db-utils";

const force = process.argv.includes("--force");
const result = prepareAndSeed(force);

if (result.seeded) {
  console.log(`Seeded demo data into ${result.file}`);
  console.log("Demo login: demo@paisapulse.in / Demo@1234");
} else {
  console.log(
    `Demo data already exists in ${result.file}. Use "npm run db:seed -- --force" to reseed.`,
  );
}
