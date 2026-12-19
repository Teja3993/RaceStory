import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../src/app.js';
import { User } from '../../src/modules/auth/user.model.js';
import { SavedAnalysis } from '../../src/modules/analyses/savedAnalysis.model.js';

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
  await SavedAnalysis.deleteMany({});
});

async function registerAgent(email, displayName) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    email,
    displayName,
    password: 'StrongPassword123',
  });
  expect(res.status).toBe(201);
  return agent;
}

describe('Auth & owner-scoped SavedAnalyses API', () => {
  it('blocks unauthenticated access to /api/analyses', async () => {
    const res = await request(app).get('/api/analyses');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('supports register, me, logout and login flow', async () => {
    const agent = await registerAgent('driver@example.com', 'Charles');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('driver@example.com');
    expect(meRes.body.user.passwordHash).toBeUndefined();

    await agent.post('/api/auth/logout');
    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);

    const loginRes = await agent.post('/api/auth/login').send({
      email: 'driver@example.com',
      password: 'StrongPassword123',
    });
    expect(loginRes.status).toBe(200);
  });

  it('enforces strict owner isolation across CRUD operations', async () => {
    const alice = await registerAgent('alice@example.com', 'Alice');
    const bob = await registerAgent('bob@example.com', 'Bob');

    const created = await alice.post('/api/analyses').send({
      meetingKey: 1219,
      sessionKey: 9161,
      title: 'Singapore 2023 Late Stint',
      notes: 'Sainz DRS defence.',
      selectedDriverNumbers: [55, 4],
    });
    expect(created.status).toBe(201);
    const id = created.body.data._id;

    // Bob cannot list, read, update, or delete Alice's note
    const bobList = await bob.get('/api/analyses');
    expect(bobList.status).toBe(200);
    expect(bobList.body.count).toBe(0);

    expect((await bob.get(`/api/analyses/${id}`)).status).toBe(404);
    expect((await bob.patch(`/api/analyses/${id}`).send({ title: 'Hijacked' })).status).toBe(404);
    expect((await bob.delete(`/api/analyses/${id}`)).status).toBe(404);

    // Alice can update and delete her own note
    const updated = await alice.patch(`/api/analyses/${id}`).send({ title: 'Updated Title' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.title).toBe('Updated Title');

    const deleted = await alice.delete(`/api/analyses/${id}`);
    expect(deleted.status).toBe(200);
    expect((await alice.get(`/api/analyses/${id}`)).status).toBe(404);
  });
});
