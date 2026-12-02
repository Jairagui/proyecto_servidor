import multer from 'multer';
import { HttpError } from '../utils/httpError';

// la foto se queda en memoria y de ahi la mandamos a cloudinary
export const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
    fileFilter: (_req, file, cb) => {
        if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true);
        else cb(HttpError.badRequest('La imagen tiene que ser jpg, png o webp'));
    },
});