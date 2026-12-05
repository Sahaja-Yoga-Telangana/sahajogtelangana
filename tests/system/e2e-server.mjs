import fs from 'fs';
import { spawn } from 'child_process';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const PORT = process.env.PORT || '3099';
const SECRET = process.env.NEXTAUTH_SECRET || 'test_secret_for_jwt_signing_purposes';
const BASE_URL = process.env.NEXTAUTH_URL || `http://localhost:${PORT}`;

let mongoServer;
let child;

async function seedDatabase(mongoUri) {
  await mongoose.connect(mongoUri);
  const db = mongoose.connection.db;

  const passwordHash = bcrypt.hashSync('password123', 10);
  const testUsers = [
    { name: 'Test User', email: 'user@test.local', password: passwordHash, role: 'User', city: 'Hyderabad' },
    { name: 'Test Yogi', email: 'yogi@test.local', password: passwordHash, role: 'Yogi', city: 'Hyderabad' },
    { name: 'Test Volunteer', email: 'volunteer@test.local', password: passwordHash, role: 'Volunteer', city: 'Hyderabad' },
    { name: 'Test Admin', email: 'admin@test.local', password: passwordHash, role: 'Admin', city: 'Hyderabad' },
    { name: 'Meera Sharma', email: 'meera@test.local', password: passwordHash, role: 'User', city: 'Hyderabad' },
    { name: 'Rohan Kulkarni', email: 'rohan@test.local', password: passwordHash, role: 'Volunteer', city: 'Pune' },
  ];

  const userIds = {};
  for (const u of testUsers) {
    const existing = await db.collection('users').findOne({ email: u.email });
    if (existing) {
      userIds[u.email] = existing._id;
    } else {
      const res = await db.collection('users').insertOne(u);
      userIds[u.email] = res.insertedId;
    }
  }

  const profiles = [
    {
      userId: userIds['meera@test.local'],
      fullName: 'Meera Sharma',
      username: 'meera.s',
      avatarUrl: '',
      city: 'Hyderabad',
      state: 'Telangana',
      ageGroup: '18-24',
      studyingOrProfession: 'Student',
      educationOrInstitution: 'Osmania University',
      skills: ['Singing', 'Teaching'],
      hobbies: ['Reading', 'Music'],
      languages: ['Telugu', 'English'],
      bio: 'Happy to help with bhajans.',
      isPublic: true,
      isModeratedHidden: false,
      moderationNote: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      userId: userIds['rohan@test.local'],
      fullName: 'Rohan Kulkarni',
      username: 'rohan_k',
      avatarUrl: '',
      city: 'Pune',
      state: 'Maharashtra',
      ageGroup: '25-30',
      studyingOrProfession: 'MBA',
      educationOrInstitution: '',
      skills: ['Event seva'],
      hobbies: ['Trekking'],
      languages: ['Marathi', 'Hindi'],
      bio: 'Private profile for E2E verification.',
      isPublic: false,
      isModeratedHidden: false,
      moderationNote: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  for (const p of profiles) {
    await db.collection('yuvaprofiles').updateOne(
      { userId: p.userId },
      { $setOnInsert: p },
      { upsert: true }
    );
  }

  await mongoose.disconnect();
}

async function shutdown() {
  if (child && !child.killed) {
    child.kill('SIGTERM');
  }
  if (mongoServer) {
    await mongoServer.stop().catch(() => {});
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

async function main() {
  let mongoUri = process.env.E2E_MONGO_URL;
  if (!mongoUri) {
    mongoServer = await MongoMemoryServer.create();
    mongoUri = mongoServer.getUri();
  }

  await seedDatabase(mongoUri);

  child = spawn('npx', ['next', 'dev', '-p', String(PORT)], {
    stdio: 'inherit',
    env: {
      ...process.env,
      MONGO_URL: mongoUri,
      NEXTAUTH_SECRET: SECRET,
      NEXTAUTH_URL: BASE_URL,
    },
  });

  child.on('exit', async (code) => {
    if (mongoServer) {
      await mongoServer.stop().catch(() => {});
    }
    process.exit(code ?? 0);
  });
}

main().catch(async (err) => {
  console.error('Failed to start E2E server:', err);
  await shutdown();
  process.exit(1);
});
