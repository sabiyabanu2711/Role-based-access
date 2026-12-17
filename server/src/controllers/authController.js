import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createUser, findUserByEmail } from '../db/userModel.js';
import { recordAudit } from '../db/auditModel.js';

const BCRYPT_ROUNDS = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function toSafeUser(userRow) {
  return {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    role: userRow.role,
    is_active: userRow.is_active,
    created_at: userRow.created_at,
  };
}

/**
 * Creates auth request handlers (register, login, current user profile).
 */
export function createAuthController({ db, jwtSecret, jwtExpiresIn }) {
  // Generated per process start so non-existent-user logins still spend bcrypt work.
  const dummyHash = bcrypt.hashSync(crypto.randomUUID(), BCRYPT_ROUNDS);

  function signToken(user) {
    return jwt.sign({ sub: String(user.id), role: user.role }, jwtSecret, {
      algorithm: 'HS256',
      expiresIn: jwtExpiresIn,
    });
  }

  async function register(req, res, next) {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = normalizeEmail(req.body?.email);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (name.length < 2 || name.length > 80) {
        return res.status(400).json({ error: 'Name must be between 2 and 80 characters' });
      }
      if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({ error: 'Please provide a valid email address' });
      }
      if (password.length < 8 || password.length > 128) {
        return res
          .status(400)
          .json({ error: 'Password must be between 8 and 128 characters' });
      }

      if (findUserByEmail(db, email)) {
        return res.status(409).json({ error: 'An account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      // Always force 'user' on public registration to block client-side privilege escalation.
      const user = createUser(db, { name, email, passwordHash, role: 'user' });

      recordAudit(db, {
        actorId: user.id,
        actorEmail: user.email,
        action: 'USER_REGISTERED',
        details: `Registered with role '${user.role}'`,
      });

      const token = signToken(user);
      return res.status(201).json({ token, user });
    } catch (err) {
      return next(err);
    }
  }

  async function login(req, res, next) {
    try {
      const email = normalizeEmail(req.body?.email);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!EMAIL_REGEX.test(email) || !password) {
        return res.status(400).json({ error: 'Valid email and password are required' });
      }

      const userRow = findUserByEmail(db, email);
      const passwordHash = userRow ? userRow.password_hash : dummyHash;
      const isMatch = await bcrypt.compare(password, passwordHash);

      if (!userRow || !isMatch) {
        recordAudit(db, {
          actorEmail: email,
          action: 'LOGIN_FAILED',
          details: 'Invalid email or password',
        });
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      if (!userRow.is_active) {
        return res.status(403).json({ error: 'Your account has been disabled' });
      }

      const user = toSafeUser(userRow);
      recordAudit(db, {
        actorId: user.id,
        actorEmail: user.email,
        action: 'USER_LOGIN',
        details: `Signed in as '${user.role}'`,
      });

      const token = signToken(user);
      return res.json({ token, user });
    } catch (err) {
      return next(err);
    }
  }

  function me(req, res) {
    return res.json({ user: req.user });
  }

  return { register, login, me };
}
