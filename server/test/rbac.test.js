import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getConfig } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { createUser } from '../src/db/userModel.js';

describe('Role-Based Access Control API', () => {
  let server;
  let baseUrl;
  let db;

  const testSecret = crypto.randomBytes(32).toString('hex');
  const adminPassword = `Admin-${crypto.randomBytes(8).toString('hex')}`;
  const userPassword = `User-${crypto.randomBytes(8).toString('hex')}`;
  const otherPassword = `Other-${crypto.randomBytes(8).toString('hex')}`;

  before(async () => {
    const appBundle = createApp({
      dbPath: ':memory:',
      jwtSecret: testSecret,
      jwtExpiresIn: '1h',
      clientOrigin: 'http://localhost:5173',
    });
    db = appBundle.db;

    const adminHash = await bcrypt.hash(adminPassword, 10);
    createUser(db, {
      name: 'Root Admin',
      email: 'admin@test.local',
      passwordHash: adminHash,
      role: 'admin',
    });

    await new Promise((resolve) => {
      server = appBundle.app.listen(0, () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  async function api(path, { method = 'GET', token, body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  it('rejects missing or weak JWT_SECRET configuration', () => {
    assert.throws(() => getConfig({ jwtSecret: '' }), /JWT_SECRET/);
    assert.throws(() => getConfig({ jwtSecret: 'too-short' }), /JWT_SECRET/);
  });

  it('blocks unauthenticated access to protected routes', async () => {
    const meRes = await api('/auth/me');
    assert.equal(meRes.status, 401);

    const notesRes = await api('/users/notes');
    assert.equal(notesRes.status, 401);

    const adminRes = await api('/admin/overview');
    assert.equal(adminRes.status, 401);
  });

  it('hashes passwords and ignores client-supplied admin role on registration', async () => {
    const regRes = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Alice Standard',
        email: 'alice@test.local',
        password: userPassword,
        role: 'admin', // Privilege escalation attempt must be ignored
      },
    });

    assert.equal(regRes.status, 201);
    assert.equal(regRes.data.user.role, 'user');
    assert.equal(regRes.data.user.password_hash, undefined);

    const stored = db
      .prepare('SELECT password_hash, role FROM users WHERE email = ?')
      .get('alice@test.local');
    assert.equal(stored.role, 'user');
    assert.notEqual(stored.password_hash, userPassword);
    assert.equal(await bcrypt.compare(userPassword, stored.password_hash), true);
  });

  it('allows standard user on user routes but blocks admin routes with 403', async () => {
    const loginRes = await api('/auth/login', {
      method: 'POST',
      body: { email: 'alice@test.local', password: userPassword },
    });
    assert.equal(loginRes.status, 200);
    const userToken = loginRes.data.token;

    const noteRes = await api('/users/notes', {
      method: 'POST',
      token: userToken,
      body: { title: 'Alice Note', content: 'Private content' },
    });
    assert.equal(noteRes.status, 201);

    const adminRes = await api('/admin/overview', { token: userToken });
    assert.equal(adminRes.status, 403);

    const roleEscalationRes = await api(`/admin/users/${loginRes.data.user.id}/role`, {
      method: 'PATCH',
      token: userToken,
      body: { role: 'admin' },
    });
    assert.equal(roleEscalationRes.status, 403);
  });

  it('prevents users from deleting another user note (IDOR protection)', async () => {
    const bobReg = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Bob User', email: 'bob@test.local', password: otherPassword },
    });
    assert.equal(bobReg.status, 201);

    const bobNote = await api('/users/notes', {
      method: 'POST',
      token: bobReg.data.token,
      body: { title: 'Bob Secret', content: 'Only Bob owns this' },
    });
    assert.equal(bobNote.status, 201);

    const aliceLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'alice@test.local', password: userPassword },
    });

    const deleteAttempt = await api(`/users/notes/${bobNote.data.note.id}`, {
      method: 'DELETE',
      token: aliceLogin.data.token,
    });
    assert.equal(deleteAttempt.status, 404);
  });

  it('allows admin management actions, blocks self-lockout, and enforces live DB role/status', async () => {
    const adminLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.local', password: adminPassword },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    const adminToken = adminLogin.data.token;
    const adminId = adminLogin.data.user.id;

    // Self-demotion and self-deletion are blocked
    const selfDemote = await api(`/admin/users/${adminId}/role`, {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'user' },
    });
    assert.equal(selfDemote.status, 400);

    const selfDelete = await api(`/admin/users/${adminId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(selfDelete.status, 400);

    const overview = await api('/admin/overview', { token: adminToken });
    assert.equal(overview.status, 200);
    const alice = overview.data.users.find((u) => u.email === 'alice@test.local');
    assert.ok(alice);

    // Promote Alice -> admin, verify Alice token now works on admin routes without re-login
    const aliceLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'alice@test.local', password: userPassword },
    });
    const aliceToken = aliceLogin.data.token;

    const promoteRes = await api(`/admin/users/${alice.id}/role`, {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'admin' },
    });
    assert.equal(promoteRes.status, 200);
    assert.equal(promoteRes.data.user.role, 'admin');

    const aliceNowAdmin = await api('/admin/overview', { token: aliceToken });
    assert.equal(aliceNowAdmin.status, 200);

    // Disable Alice -> existing token immediately gets 403
    const disableRes = await api(`/admin/users/${alice.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { isActive: false },
    });
    assert.equal(disableRes.status, 200);
    assert.equal(disableRes.data.user.is_active, 0);

    const disabledCheck = await api('/auth/me', { token: aliceToken });
    assert.equal(disabledCheck.status, 403);

    // Delete Bob
    const bob = overview.data.users.find((u) => u.email === 'bob@test.local');
    const deleteBob = await api(`/admin/users/${bob.id}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(deleteBob.status, 200);
  });
});
