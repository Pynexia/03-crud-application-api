import { z } from 'zod';
import { PRODUCT_SORTS, PRODUCT_STATUSES } from '../utils/constants.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const hasAtMostTwoDecimals = (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

const nameSchema = z
  .string({ required_error: 'Name is required', invalid_type_error: 'Name must be a string' })
  .trim()
  .min(1, 'Name cannot be empty')
  .max(120, 'Name cannot exceed 120 characters');

const skuSchema = z
  .string({ required_error: 'SKU is required', invalid_type_error: 'SKU must be a string' })
  .trim()
  .toUpperCase()
  .min(3, 'SKU must be at least 3 characters')
  .max(32, 'SKU cannot exceed 32 characters')
  .regex(/^[A-Z0-9][A-Z0-9._-]{2,31}$/, 'SKU may only contain letters, numbers, dots, underscores and hyphens');

const descriptionSchema = z
  .union([
    z.string({ invalid_type_error: 'Description must be a string or null' }).trim().max(2000, 'Description cannot exceed 2000 characters'),
    z.null(),
  ])
  .optional();

const categorySchema = z
  .string({ required_error: 'Category is required', invalid_type_error: 'Category must be a string' })
  .trim()
  .min(2, 'Category must be at least 2 characters')
  .max(60, 'Category cannot exceed 60 characters')
  .regex(/^[\p{L}\p{N}\p{M}][\p{L}\p{N}\p{M}\s&/_.-]*$/u, 'Category contains invalid characters');

const priceSchema = z
  .number({ required_error: 'Price is required', invalid_type_error: 'Price must be a number' })
  .finite('Price must be a finite number')
  .min(0, 'Price cannot be negative')
  .max(9999999999.99, 'Price is too large')
  .refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimal places');

const quantitySchema = z
  .number({ required_error: 'Quantity is required', invalid_type_error: 'Quantity must be a number' })
  .int('Quantity must be an integer')
  .min(0, 'Quantity cannot be negative')
  .max(1000000, 'Quantity is too large');

const statusSchema = z.enum([...PRODUCT_STATUSES], {
  errorMap: () => ({ message: `Status must be one of: ${PRODUCT_STATUSES.join(', ')}` }),
});

export const productIdParamsSchema = z.object({ id: z.string().regex(uuidPattern, 'Invalid product id') }).strict();

export const createProductSchema = z
  .object({
    name: nameSchema,
    sku: skuSchema,
    description: descriptionSchema,
    category: categorySchema,
    price: priceSchema,
    quantity: quantitySchema.optional(),
    status: statusSchema.optional(),
  })
  .strict();

export const replaceProductSchema = z
  .object({
    name: nameSchema,
    sku: skuSchema,
    description: descriptionSchema,
    category: categorySchema,
    price: priceSchema,
    quantity: quantitySchema,
    status: statusSchema.optional(),
  })
  .strict();

export const updateProductSchema = z
  .object({
    name: nameSchema.optional(),
    sku: skuSchema.optional(),
    description: descriptionSchema,
    category: categorySchema.optional(),
    price: priceSchema.optional(),
    quantity: quantitySchema.optional(),
    status: statusSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field must be provided' });

export const listProductsQuerySchema = z
  .object({
    search: z.string().trim().min(1).max(100).optional(),
    category: z.string().trim().min(1).max(60).optional(),
    status: statusSchema.optional(),
    minPrice: z.coerce.number().finite().min(0).max(9999999999.99).optional(),
    maxPrice: z.coerce.number().finite().min(0).max(9999999999.99).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z
      .enum([...PRODUCT_SORTS], { errorMap: () => ({ message: `Sort must be one of: ${PRODUCT_SORTS.join(', ')}` }) })
      .default('newest'),
  })
  .strict()
  .refine((value) => value.minPrice === undefined || value.maxPrice === undefined || value.minPrice <= value.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  });
