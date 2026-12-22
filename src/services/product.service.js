import { Op } from 'sequelize';
import { Product } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeLikePattern, pickDefined } from '../utils/helpers.js';

const WRITABLE_FIELDS = ['name', 'sku', 'description', 'category', 'price', 'quantity', 'status'];

const SORT_MAP = Object.freeze({
  newest: [['createdAt', 'DESC']],
  oldest: [['createdAt', 'ASC']],
  name: [['name', 'ASC']],
  price_asc: [['price', 'ASC'], ['name', 'ASC']],
  price_desc: [['price', 'DESC'], ['name', 'ASC']],
  quantity_asc: [['quantity', 'ASC'], ['name', 'ASC']],
  quantity_desc: [['quantity', 'DESC'], ['name', 'ASC']],
});

function buildWhere({ search, category, status, minPrice, maxPrice }) {
  const where = {};

  if (category) where.category = category;
  if (status) where.status = status;

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) where.price[Op.gte] = minPrice;
    if (maxPrice !== undefined) where.price[Op.lte] = maxPrice;
  }

  if (search) {
    const pattern = `%${escapeLikePattern(search)}%`;
    where[Op.or] = [
      { name: { [Op.iLike]: pattern } },
      { sku: { [Op.iLike]: pattern } },
      { description: { [Op.iLike]: pattern } },
      { category: { [Op.iLike]: pattern } },
    ];
  }

  return where;
}

function mapWriteError(error) {
  if (error?.name === 'SequelizeUniqueConstraintError') {
    return new ApiError(409, 'A product with this SKU already exists');
  }
  return error;
}

export async function listProducts(query) {
  const { page, limit, sort } = query;
  const where = buildWhere(query);
  const offset = (page - 1) * limit;

  const { rows, count } = await Product.findAndCountAll({
    where,
    order: SORT_MAP[sort],
    limit,
    offset,
    distinct: true,
  });

  return {
    products: rows,
    meta: {
      total: count,
      page,
      limit,
      pages: count === 0 ? 0 : Math.ceil(count / limit),
    },
  };
}

export async function getProductById(id) {
  const product = await Product.findByPk(id);
  if (!product) throw new ApiError(404, 'Product not found');
  return product;
}

export async function createProduct(payload) {
  try {
    return await Product.create(pickDefined(payload, WRITABLE_FIELDS));
  } catch (error) {
    throw mapWriteError(error);
  }
}

export async function replaceProduct(id, payload) {
  const product = await getProductById(id);

  product.set({
    name: payload.name,
    sku: payload.sku,
    description: payload.description ?? null,
    category: payload.category,
    price: payload.price,
    quantity: payload.quantity,
    status: payload.status ?? 'active',
  });

  try {
    await product.save();
  } catch (error) {
    throw mapWriteError(error);
  }

  return product;
}

export async function updateProduct(id, payload) {
  const product = await getProductById(id);
  const fields = pickDefined(payload, WRITABLE_FIELDS);

  for (const [key, value] of Object.entries(fields)) {
    product[key] = value;
  }

  try {
    await product.save();
  } catch (error) {
    throw mapWriteError(error);
  }

  return product;
}

export async function deleteProduct(id) {
  const product = await getProductById(id);
  await product.destroy();
}
