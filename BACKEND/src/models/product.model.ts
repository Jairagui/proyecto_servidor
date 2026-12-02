import { Schema, model } from 'mongoose';

// cantidad que hay de cada talla
const tallaSchema = new Schema(
    {
      size: { type: String, required: true },
      stock: { type: Number, required: true, min: 0 },
    },
    { _id: false },
);

const productSchema = new Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String },
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0 },
  availability: { type: Boolean, default: true },
  size: { type: [String], required: true },
  stockBySize: { type: [tallaSchema], default: [] },
  dateUploaded: { type: Date, default: Date.now },
  imageUrl: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export const Product = model('products', productSchema);