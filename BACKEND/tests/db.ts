import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

// mongo en memoria, tiene que ser replica set porque los pedidos usan transacciones
let mongo: MongoMemoryReplSet;

export async function conectar() {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}

export async function desconectar() {
  await mongoose.disconnect();
  await mongo.stop();
}

// borra todo para que cada prueba empiece limpia
export async function limpiar() {
  const colecciones = await mongoose.connection.db!.collections();
  for (const c of colecciones) await c.deleteMany({});
}
