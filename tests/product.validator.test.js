import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamsSchema,
  replaceProductSchema,
  updateProductSchema,
} from '../src/validators/product.validator.js';

const validProduct = {
  name: 'Mechanical Keyboard',
  sku: ' kb-001 ',
  description: 'Hot-swappable keyboard',
  category: 'Electronics',
  price: 79.99,
  quantity: 12,
  status: 'active',
};

test('createProductSchema accepts and normalizes a valid product', () => {
  const product = createProductSchema.parse(validProduct);
  assert.equal(product.sku, 'KB-001');
  assert.equal(product.price, 79.99);
});

test('createProductSchema rejects invalid SKU, price, quantity, category and unknown fields', () => {
  assert.equal(createProductSchema.safeParse({ ...validProduct, sku: 'A' }).success, false);
  assert.equal(createProductSchema.safeParse({ ...validProduct, sku: 'bad sku!' }).success, false);
  assert.equal(createProductSchema.safeParse({ ...validProduct, price: 19.999 }).success, false);
  assert.equal(createProductSchema.safeParse({ ...validProduct, price: -1 }).success, false);
  assert.equal(createProductSchema.safeParse({ ...validProduct, price: '19.99' }).success, false);
  assert.equal(createProductSchema.safeParse({ ...validProduct, quantity: 1.5 }).success, false);
  assert.equal(createProductSchema.safeParse({ ...validProduct, category: '<script>' }).success, false);
  assert.equal(createProductSchema.safeParse({ ...validProduct, isAdmin: true }).success, false);
});

test('createProductSchema allows null description and defaults quantity at the model layer', () => {
  const result = createProductSchema.parse({
    name: 'Mouse',
    sku: 'MS-001',
    category: 'Electronics',
    price: 20,
    description: null,
  });
  assert.equal(result.description, null);
  assert.equal(result.quantity, undefined);
});

test('replaceProductSchema requires the full replaceable payload including quantity', () => {
  assert.equal(replaceProductSchema.safeParse(validProduct).success, true);
  assert.equal(replaceProductSchema.safeParse({ ...validProduct, quantity: undefined }).success, false);
  assert.equal(replaceProductSchema.safeParse({ ...validProduct, name: undefined }).success, false);
});

test('updateProductSchema requires at least one allowed field and accepts clearing description', () => {
  assert.equal(updateProductSchema.safeParse({}).success, false);
  assert.equal(updateProductSchema.safeParse({ id: 'x' }).success, false);
  assert.equal(updateProductSchema.safeParse({ description: null }).success, true);
  assert.equal(updateProductSchema.safeParse({ price: 10.5 }).success, true);
});

test('productIdParamsSchema accepts only UUID values', () => {
  assert.equal(productIdParamsSchema.safeParse({ id: '8f9d1a2b-3c4d-4e5f-8a9b-0c1d2e3f4a5b' }).success, true);
  assert.equal(productIdParamsSchema.safeParse({ id: '1 OR 1=1' }).success, false);
  assert.equal(productIdParamsSchema.safeParse({ id: '8f9d1a2b-3c4d-4e5f-8a9b-0c1d2e3f4a5b', extra: 'x' }).success, false);
});

test('listProductsQuerySchema applies defaults and validates price range and pagination', () => {
  const defaults = listProductsQuerySchema.parse({});
  assert.deepEqual(defaults, { page: 1, limit: 20, sort: 'newest' });

  assert.equal(listProductsQuerySchema.safeParse({ minPrice: '10', maxPrice: '20.50' }).success, true);
  assert.equal(listProductsQuerySchema.safeParse({ minPrice: '30', maxPrice: '20' }).success, false);
  assert.equal(listProductsQuerySchema.safeParse({ limit: '101' }).success, false);
  assert.equal(listProductsQuerySchema.safeParse({ page: '0' }).success, false);
  assert.equal(listProductsQuerySchema.safeParse({ status: 'deleted' }).success, false);
  assert.equal(listProductsQuerySchema.safeParse({ unknown: 'x' }).success, false);
});
