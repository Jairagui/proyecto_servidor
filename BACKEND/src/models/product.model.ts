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
    size: { type: [String], required: true },
    stockBySize: { type: [tallaSchema], default: [] },
    imageUrl: { type: String },
    // id de la foto en cloudinary, sirve para borrarla
    imageId: { type: String },
    createdAt: { type: Date, default: Date.now },
});

export const Product = model('products', productSchema);