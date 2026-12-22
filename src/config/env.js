import 'dotenv/config';
import { z } from 'zod';

const booleanFromString = z.preprocess((value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase());
  return value;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DB_HOST: z.string().min(1, 'DB_HOST is required'),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  DB_NAME: z.string().min(1, 'DB_NAME is required'),
  DB_USER: z.string().min(1, 'DB_USER is required'),
  DB_PASSWORD: z.string().min(12, 'DB_PASSWORD must be at least 12 characters'),
  DB_SSL: booleanFromString.default(false),
  DB_SSL_REJECT_UNAUTHORIZED: booleanFromString.default(true),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  TRUST_PROXY: booleanFromString.default(false),
  RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  RATE_LIMIT_MAX: z.coerce.number().int().min(10).max(10000).default(300),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
  throw new Error(`Invalid environment configuration: ${details}`);
}

const data = parsed.data;
const corsOrigins = data.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean);

if (data.NODE_ENV === 'production' && (corsOrigins.length === 0 || corsOrigins.includes('*'))) {
  throw new Error('CORS_ORIGINS must be an explicit allowlist in production');
}

export const env = Object.freeze({
  ...data,
  CORS_ORIGINS: corsOrigins,
  IS_PRODUCTION: data.NODE_ENV === 'production',
});
