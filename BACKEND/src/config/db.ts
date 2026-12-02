import mongoose from 'mongoose';
import { env } from './env';

export async function connectDB() {
  await mongoose.connect(env.MONGO_URI);

  // revisamos que mongo sea replica set porque las transacciones lo necesitan
  const info = await mongoose.connection.db!.admin().command({ hello: 1 });
  if (!info.setName) {
    await mongoose.disconnect();
    throw new Error('MongoDB tiene que ser replica set para los pedidos  usa el docker-compose o Atlas ver README');
  }

  console.log('Conectado a MongoDB');
}