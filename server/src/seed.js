import bcrypt from 'bcryptjs';
import { getConfig } from './config/env.js';
import { createDatabase } from './db/database.js';
import { createUser, findUserByEmail } from './db/userModel.js';
import { recordAudit } from './db/auditModel.js';

const BCRYPT_ROUNDS = 12;

/**
 * Seeds initial admin and standard user accounts from environment variables.
 * Never embeds credentials in source code.
 */
async function seed() {
  const config = getConfig();
  const accounts = [
    {
      name: process.env.SEED_ADMIN_NAME?.trim() || 'Admin User',
      email: process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase(),
      password: process.env.SEED_ADMIN_PASSWORD,
      role: 'admin',
    },
    {
      name: process.env.SEED_USER_NAME?.trim() || 'Standard User',
      email: process.env.SEED_USER_EMAIL?.trim().toLowerCase(),
      password: process.env.SEED_USER_PASSWORD,
      role: 'user',
    },
  ].filter((account) => account.email && account.password);

  if (accounts.length === 0) {
    throw new Error(
      'Set SEED_ADMIN_EMAIL & SEED_ADMIN_PASSWORD (and optionally SEED_USER_*) in .env before running seed.'
    );
  }

  const db = createDatabase(config.dbPath);
  try {
    for (const account of accounts) {
      if (account.password.length < 8) {
        throw new Error(`Seed password for ${account.email} must be at least 8 characters.`);
      }

      const existing = findUserByEmail(db, account.email);
      if (existing) {
        console.log(`Skipped existing ${account.role}: ${account.email}`);
        continue;
      }

      const passwordHash = await bcrypt.hash(account.password, BCRYPT_ROUNDS);
      const created = createUser(db, {
        name: account.name,
        email: account.email,
        passwordHash,
        role: account.role,
      });

      recordAudit(db, {
        actorId: created.id,
        actorEmail: created.email,
        action: 'ACCOUNT_SEEDED',
        details: `Seeded '${created.role}' account`,
      });
      console.log(`Created ${created.role}: ${created.email}`);
    }
  } finally {
    db.close();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
