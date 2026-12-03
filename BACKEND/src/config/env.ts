import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  MONGO_URI: z.string().min(1, 'es obligatorio'),
  JWT_SECRET: z.string().min(16, 'debe tener al menos 16 caracteres'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  // cuenta de cloudinary para las fotos de los productos
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  // llave secreta de stripe sk_test_ para los pagos
  STRIPE_SECRET_KEY: z.string().optional(),
  // a donde regresa stripe despues de pagar
  FRONTEND_URL: z.string().default('http://localhost:5173'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Variables de entorno inválidas revisa .env.example:');
  parsed.error.issues.forEach((i) => console.error(`- ${i.path.join('.')}: ${i.message}`));
  process.exit(1);
}

export const env = parsed.data;