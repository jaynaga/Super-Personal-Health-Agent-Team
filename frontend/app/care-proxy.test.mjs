import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.CARE_API_URL = 'http://127.0.0.1:8000/';
const { default: config } = await import('../next.config.mjs');
const routes = await config.rewrites();
const matches = path => routes.filter(route => new RegExp(`^${route.source.replace(/:[a-z]+/g, '[^/]+')}$`).test(path));

test('proxy never exposes clinical ingestion or arbitrary backend routes', () => {
  for (const path of ['/care-api/v1/events', '/care-api/v1/demo/providers/p1/status', '/care-api/docs', '/care-api/openapi.json']) {
    assert.deepEqual(matches(path), [], path);
  }
});

test('proxy retains the workspace read and revision-gated action contract', () => {
  for (const path of ['/health', '/v1/identities', '/v1/household', '/v1/profiles/raj/sources',
    '/v1/profiles/raj/sources/e1', '/v1/profiles/raj/chat', '/v1/profiles/raj/tasks/t1/approve',
    '/v1/profiles/raj/tasks/t1/visit-summary', '/v1/profiles/raj/agent/runs', '/v1/demo/confirm',
    '/v1/profiles/grace/tasks/t1/voice', '/v1/profiles/grace/tasks/t1/voice/approve', '/v1/profiles/grace/tasks/t1/voice/decline']) {
    const [route] = matches(`/care-api${path}`);
    assert.ok(route, path);
    assert.ok(route.destination.startsWith('http://127.0.0.1:8000/'));
  }
});
