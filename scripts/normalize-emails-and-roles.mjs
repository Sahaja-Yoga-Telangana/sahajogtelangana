/**
 * Safe one-time migration/backfill script for email normalization & role mismatches.
 *
 * Default mode is DRY RUN (no writes). Pass --apply to persist changes.
 *
 * Usage:
 *   MONGO_URL="mongodb+srv://..." node scripts/normalize-emails-and-roles.mjs
 *   MONGO_URL="mongodb+srv://..." node scripts/normalize-emails-and-roles.mjs --apply
 */

import mongoose from "mongoose";

const APPLY = process.argv.includes("--apply");
const MONGO_URL = process.env.MONGO_URL;

if (!MONGO_URL) {
  console.error("Error: MONGO_URL environment variable is required.");
  process.exit(1);
}

const ROLE_PRIORITY = {
  admin: 4,
  volunteer: 3,
  yogi: 2,
  user: 1,
};

function roleRank(role) {
  return ROLE_PRIORITY[String(role || "user").trim().toLowerCase()] || 0;
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

async function main() {
  await mongoose.connect(MONGO_URL);
  const db = mongoose.connection.db;
  console.log(`Connected to MongoDB (${APPLY ? "APPLY" : "DRY-RUN"} mode).`);

  // 1. Inspect users for mixed-case emails and case-variant duplicates
  const users = await db.collection("users").find({}, { projection: { _id: 1, email: 1, role: 1, name: 1 } }).toArray();
  const usersByEmail = new Map();

  for (const user of users) {
    const norm = normalizeEmail(user.email);
    if (!norm) continue;
    if (!usersByEmail.has(norm)) usersByEmail.set(norm, []);
    usersByEmail.get(norm).push(user);
  }

  let mixedCaseUsers = 0;
  let duplicateEmailGroups = 0;

  for (const [normEmail, docs] of usersByEmail.entries()) {
    if (docs.length > 1) {
      duplicateEmailGroups++;
      // Sort descending by role priority so highest privilege stays primary
      docs.sort((a, b) => roleRank(b.role) - roleRank(a.role));
      const [primary, ...duplicates] = docs;
      console.warn(
        `[DUPLICATE USERS] email=${normEmail} count=${docs.length} keep=${primary._id}(role=${primary.role}) duplicates=${duplicates.map((d) => `${d._id}(role=${d.role})`).join(",")}`
      );
      if (APPLY) {
        if (primary.email !== normEmail) {
          await db.collection("users").updateOne({ _id: primary._id }, { $set: { email: normEmail } });
        }
        // Leave manual merge or delete to operator unless safe — log clearly
        console.warn(`  -> Normalized primary ${primary._id}. Review duplicates manually before deleting.`);
      }
    } else if (docs[0].email !== normEmail) {
      mixedCaseUsers++;
      console.log(`[USER EMAIL] ${docs[0]._id}: "${docs[0].email}" -> "${normEmail}"`);
      if (APPLY) {
        await db.collection("users").updateOne({ _id: docs[0]._id }, { $set: { email: normEmail } });
      }
    }
  }

  // 2. Normalize volunteerprofiles & volunteerrequests emails
  for (const collName of ["volunteerprofiles", "volunteerrequests"]) {
    const records = await db.collection(collName).find({}, { projection: { _id: 1, email: 1, status: 1 } }).toArray();
    let updated = 0;
    for (const rec of records) {
      const norm = normalizeEmail(rec.email);
      if (norm && rec.email !== norm) {
        updated++;
        console.log(`[${collName}] ${rec._id}: "${rec.email}" -> "${norm}"`);
        if (APPLY) {
          await db.collection(collName).updateOne({ _id: rec._id }, { $set: { email: norm } });
        }
      }
    }
    console.log(`${collName}: ${updated} mixed-case email record(s) found.`);
  }

  // 3. Detect approved volunteerrequests / active volunteerprofiles where User.role is still "User"
  const approvedEmails = new Set();
  const approvedReqs = await db.collection("volunteerrequests").find({ status: "Approved" }, { projection: { email: 1 } }).toArray();
  approvedReqs.forEach((r) => approvedEmails.add(normalizeEmail(r.email)));

  const activeVols = await db.collection("volunteerprofiles").find({ isActive: { $ne: false } }, { projection: { email: 1 } }).toArray();
  activeVols.forEach((v) => approvedEmails.add(normalizeEmail(v.email)));

  let roleBackfills = 0;
  for (const email of approvedEmails) {
    if (!email) continue;
    const matched = usersByEmail.get(email) || [];
    for (const u of matched) {
      if (roleRank(u.role) < roleRank("Volunteer")) {
        roleBackfills++;
        console.log(`[ROLE BACKFILL] user=${u._id} email=${email}: "${u.role}" -> "Volunteer"`);
        if (APPLY) {
          await db.collection("users").updateOne({ _id: u._id }, { $set: { role: "Volunteer" } });
        }
      }
    }
  }

  console.log("Summary:", {
    mode: APPLY ? "APPLY" : "DRY-RUN",
    mixedCaseUsers,
    duplicateEmailGroups,
    roleBackfills,
  });

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
