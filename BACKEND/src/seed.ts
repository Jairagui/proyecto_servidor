// crea el admin y unos productos de ejemplo, solo para local
// el correo y la contraseña del admin vienen del .env
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from './config/env';
import { connectDB } from './config/db';
import { User } from './models/user.model';
import { Product } from './models/product.model';
import { createProduct } from './services/product.service';

const seedSchema = z.object({
  SEED_ADMIN_EMAIL: z.string().trim().email('debe ser un correo válido'),
  SEED_ADMIN_PASSWORD: z
      .string()
      .min(12, 'debe tener al menos 12 caracteres')
      .regex(/[a-z]/, 'debe tener al menos una minúscula')
      .regex(/[A-Z]/, 'debe tener al menos una mayúscula')
      .regex(/[0-9]/, 'debe tener al menos un número')
      .regex(/[^a-zA-Z0-9]/, 'debe tener al menos un símbolo'),
});

async function seed() {
  if (env.NODE_ENV === 'production') {
    console.error('El seed es solo para desarrollo local, no se puede correr con NODE_ENV=production');
    process.exit(1);
  }

  // si la contraseña no es segura no seguimos (nunca la imprimimos)
  const parsed = seedSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('No se puede correr el seed, revisa tu .env:');
    parsed.error.issues.forEach((i) => console.error(`- ${i.path.join('.')}: ${i.message}`));
    process.exit(1);
  }
  const email = parsed.data.SEED_ADMIN_EMAIL.toLowerCase();
  const password = await bcrypt.hash(parsed.data.SEED_ADMIN_PASSWORD, 10);

  await connectDB();

  // si ya existe le cambiamos la contraseña por la del .env
  const admin = await User.findOne({ email });
  if (admin) {
    admin.password = password;
    admin.role = 'admin';
    await admin.save();
    console.log(`El admin ${email} ya existía, se actualizó su contraseña`);
  } else {
    await User.create({ name: 'Administrador', email, password, role: 'admin' });
    console.log(`Admin creado: ${email}`);
  }

  // productos de ejemplo, se crean con el service para que pasen por la validacion de tallas
  if ((await Product.countDocuments()) === 0) {
    const productos = [
      { name: 'Playera básica blanca', description: 'Algodón 100%', price: 249, stock: 30,
        stockBySize: [{ size: 'S', stock: 10 }, { size: 'M', stock: 10 }, { size: 'L', stock: 10 }] },
      { name: 'Playera oversize negra', description: 'Corte holgado', price: 349, stock: 18,
        stockBySize: [{ size: 'M', stock: 6 }, { size: 'L', stock: 6 }, { size: 'XL', stock: 6 }] },
      { name: 'Hoodie azul marino', description: 'Con capucha', price: 899, stock: 12,
        stockBySize: [{ size: 'M', stock: 6 }, { size: 'L', stock: 6 }] },
      { name: 'Jeans slim fit', description: 'Mezclilla azul', price: 999, stock: 15,
        stockBySize: [{ size: 'S', stock: 5 }, { size: 'M', stock: 5 }, { size: 'L', stock: 5 }] },
      { name: 'Chamarra de mezclilla', description: 'Clásica', price: 1299, stock: 0,
        stockBySize: [{ size: 'M', stock: 0 }, { size: 'L', stock: 0 }] },
      { name: 'Gorra bordada', description: 'Ajustable', price: 250, stock: 25,
        stockBySize: [{ size: 'U', stock: 25 }] },
    ];
    for (const p of productos) await createProduct(p);
    console.log('Productos de ejemplo creados');
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Error en el seed:', err.message);
  process.exit(1);
});