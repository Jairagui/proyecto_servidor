// variables para las pruebas, asi no se usa el .env de nadie
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'secreto-solo-para-las-pruebas';
process.env.MONGO_URI = 'mongodb://se-cambia-en-db.ts';
process.env.STRIPE_SECRET_KEY = '';
process.env.CLOUDINARY_CLOUD_NAME = '';
