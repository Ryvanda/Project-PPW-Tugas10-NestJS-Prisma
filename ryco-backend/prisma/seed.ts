import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { createInitialSamples } from '../src/samples/constants/initial-samples.constant.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required to run Prisma seed.');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const initialSamples = createInitialSamples();

  for (const sample of initialSamples) {
    await prisma.sample.upsert({
      where: { id: sample.id },
      update: {},
      create: sample,
    });
  }

  const total = await prisma.sample.count();
  console.log(`Seed complete. Total samples in PostgreSQL: ${total}`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
