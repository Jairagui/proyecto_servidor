import { Schema, model } from 'mongoose';

export type Role = 'customer' | 'admin';

const userSchema = new Schema({
  name: { type: String, required: [true, 'El nombre es obligatorio'], trim: true },
  email: {
    type: String,
    required: [true, 'El correo es obligatorio'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/.+@.+\..+/, 'El correo no tiene un formato válido'],
  },
  // select false evita que el hash salga en las consultas
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  joinedAt: { type: Date, default: Date.now },
});

export const User = model('users', userSchema);