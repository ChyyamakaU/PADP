import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().trim().min(1, 'DATABASE_URL is required'),
  DATABASE_SSL: z.string().trim().default('true'),
  DB_CA_CERT: z.string().trim().optional(),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters long'),
  JWT_EXPIRES_IN: z.string().trim().min(1).default('8h'),
  CORS_ORIGIN: z.string().trim().min(1).default('http://localhost:5173'),
  USSD_WEBHOOK_SECRET: z.string().optional(),
  ALLOW_PUBLIC_USSD_CALLBACK: z.string().trim().default('true'),
  GEMINI_API_KEY: z.string().trim().optional(),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.5-flash-lite'),
  AI_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formattedErrors = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment configuration:\n${formattedErrors}`);
}

const data = parsed.data;
const corsOrigins = data.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = Object.freeze({
  ...data,
  corsOrigins,
  isProduction: data.NODE_ENV === 'production',
  useSsl: data.DATABASE_SSL.toLowerCase() !== 'false',
  allowPublicUssdCallback: data.ALLOW_PUBLIC_USSD_CALLBACK.toLowerCase() === 'true',
});

export default env;
