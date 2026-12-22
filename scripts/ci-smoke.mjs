import assert from 'node:assert/strict';

const base = process.env.API_URL || 'http://localhost:3002';

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const finalHeaders = { ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';

  const res = await fetch(`${base}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = text;
  }

  return { status: res.status, body: json, headers: res.headers };
}

const health = await request('/health');
assert.equal(health.status, 200);
assert.equal(health.headers.get('x-powered-by'), null);
assert.ok(health.headers.get('content-security-policy'));

const sku = `CI-${Date.now()}`;
const created = await request('/api/v1/products', {
  method: 'POST',
  body: {
    name: 'CI Smoke Keyboard',
    sku,
    description: 'CI smoke test product',
    category: 'Electronics',
    price: 49.99,
    quantity: 5,
  },
});
assert.equal(created.status, 201);
const productId = created.body.data.id;
assert.ok(created.headers.get('location')?.endsWith(`/api/v1/products/${productId}`));

const list = await request('/api/v1/products?search=CI%20Smoke%20Keyboard&minPrice=10&maxPrice=60');
assert.equal(list.status, 200);
assert.ok(list.body.data.some((product) => product.id === productId));

const replaced = await request(`/api/v1/products/${productId}`, {
  method: 'PUT',
  body: {
    name: 'CI Smoke Keyboard Pro',
    sku,
    description: null,
    category: 'Electronics',
    price: 59.5,
    quantity: 8,
    status: 'active',
  },
});
assert.equal(replaced.status, 200);
assert.equal(replaced.body.data.name, 'CI Smoke Keyboard Pro');
assert.equal(replaced.body.data.description, null);

const patched = await request(`/api/v1/products/${productId}`, {
  method: 'PATCH',
  body: { quantity: 3, status: 'inactive' },
});
assert.equal(patched.status, 200);
assert.equal(patched.body.data.quantity, 3);
assert.equal(patched.body.data.status, 'inactive');

const blockedOrigin = await request('/api/v1/products', {
  method: 'POST',
  headers: { Origin: 'https://evil.example' },
  body: { name: 'blocked' },
});
assert.equal(blockedOrigin.status, 403);

const deleted = await request(`/api/v1/products/${productId}`, { method: 'DELETE' });
assert.equal(deleted.status, 204);

console.log('CRUD API smoke test passed');
