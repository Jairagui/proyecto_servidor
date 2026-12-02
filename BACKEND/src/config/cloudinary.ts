import { v2 as cloudinary } from 'cloudinary';
import { env } from './env';

// datos de la cuenta de cloudinary vienen del .env
cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
});

export default cloudinary;