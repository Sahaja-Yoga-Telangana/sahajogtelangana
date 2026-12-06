import fs from "fs";
import path from "path";
import mongoose from "mongoose";

function loadEnv() {
  for (const fname of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), fname);
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let val = m[2];
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[m[1]]) process.env[m[1]] = val;
    }
  }
}

async function run() {
  loadEnv();
  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) {
    throw new Error("MONGO_URL missing in environment");
  }

  await mongoose.connect(mongoUrl);
  const db = mongoose.connection.db;

  const resourcesPath = path.join(process.cwd(), "src/data/resources-seed.json");
  const resources = JSON.parse(fs.readFileSync(resourcesPath, "utf8"));
  const resCol = db.collection("resources");

  let resUpserts = 0;
  const resOps = resources.map((r) => ({
    updateOne: {
      filter: { slug: r.slug },
      update: { $set: { ...r, isActive: true, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      upsert: true,
    },
  }));
  if (resOps.length > 0) {
    const out = await resCol.bulkWrite(resOps, { ordered: false });
    resUpserts = (out.upsertedCount || 0) + (out.modifiedCount || 0);
  }

  const bhajansPath = path.join(process.cwd(), "src/data/bhajans-seed.json");
  const bhajanData = JSON.parse(fs.readFileSync(bhajansPath, "utf8"));
  const songs = bhajanData.songs || [];
  const bhajanCol = db.collection("bhajans");

  const CHUNK = 300;
  let bhUpserts = 0;
  for (let i = 0; i < songs.length; i += CHUNK) {
    const slice = songs.slice(i, i + CHUNK);
    const ops = slice.map((s) => ({
      updateOne: {
        filter: { songKey: s.songKey },
        update: { $set: { ...s, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
        upsert: true,
      },
    }));
    const out = await bhajanCol.bulkWrite(ops, { ordered: false });
    bhUpserts += (out.upsertedCount || 0) + (out.modifiedCount || 0);
  }

  const [resTotal, bhTotal] = await Promise.all([
    resCol.countDocuments({ isActive: true }),
    bhajanCol.countDocuments({}),
  ]);

  console.log(`Seed complete -> resources active: ${resTotal} (touched ${resUpserts}), bhajans total: ${bhTotal} (touched ${bhUpserts})`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
