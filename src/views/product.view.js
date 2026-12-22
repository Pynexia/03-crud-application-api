function toIso(value) {
  return value ? new Date(value).toISOString() : null;
}

function formatPrice(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : '0.00';
}

export function toProductView(product) {
  const source = typeof product.toJSON === 'function' ? product.toJSON() : product;
  return {
    id: source.id,
    name: source.name,
    sku: source.sku,
    description: source.description ?? null,
    category: source.category,
    price: formatPrice(source.price),
    quantity: source.quantity,
    status: source.status,
    createdAt: toIso(source.createdAt),
    updatedAt: toIso(source.updatedAt),
  };
}

export function toProductListView(products) {
  return products.map(toProductView);
}
