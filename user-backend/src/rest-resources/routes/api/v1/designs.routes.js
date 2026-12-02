import { Router } from 'express';
import multer from 'multer';
import { AppError } from '@src/errors/app.error.js';
import DesignsController from '@controllers/designs.controller.js';
import asyncHandler from '@src/utils/async-handler.js';
import { IMAGE_RULES } from '@src/services/designs/cloudinary.service.js';
import contextMiddleware from '@src/rest-resources/middlewares/context.middleware.js';
import isUserAuthenticated from '@src/rest-resources/middlewares/isUserAuthenticated.middleware.js';
import rateLimitMiddleware from '@src/rest-resources/middlewares/rateLimit.middleware.js';
import requestValidationMiddleware from '@src/rest-resources/middlewares/requestValidation.middleware.js';
import {
  createDesignSchema,
  designAssetIdParamsSchema,
  designIdParamsSchema,
  designListQuerySchema,
  updateDesignSchema
} from '@src/json-schemas/designs/design.schema.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: IMAGE_RULES.MAX_SIZE_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!IMAGE_RULES.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return callback(AppError.validation('Upload a valid JPEG, PNG, or WebP image.'));
    }
    callback(null, true);
  }
});
const saveRateLimit = rateLimitMiddleware({
  points: 60,
  duration: 60,
  keyPrefix: 'rl_user_design_save',
  errorMessage: 'Too many design changes. Please wait a moment and try again.'
});

const authenticate = [contextMiddleware(false), isUserAuthenticated()];
const uploadAsset = (req, res, next) => upload.single('file')(req, res, (error) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return next(AppError.validation('Images must be 6 MB or smaller.'));
  }
  next(error);
});

router.post('/assets', ...authenticate, saveRateLimit, uploadAsset, asyncHandler(DesignsController.uploadAsset));
router.get('/assets/:assetId', ...authenticate, requestValidationMiddleware({ paramsSchema: designAssetIdParamsSchema }), asyncHandler(DesignsController.getAsset));
router.get('/', ...authenticate, requestValidationMiddleware({ querySchema: designListQuerySchema }), asyncHandler(DesignsController.list));
router.post('/', ...authenticate, saveRateLimit, requestValidationMiddleware({ bodySchema: createDesignSchema }), asyncHandler(DesignsController.create));
router.get('/:id', ...authenticate, requestValidationMiddleware({ paramsSchema: designIdParamsSchema }), asyncHandler(DesignsController.get));
router.patch('/:id', ...authenticate, saveRateLimit, requestValidationMiddleware({ paramsSchema: designIdParamsSchema, bodySchema: updateDesignSchema }), asyncHandler(DesignsController.update));
router.delete('/:id', ...authenticate, requestValidationMiddleware({ paramsSchema: designIdParamsSchema }), asyncHandler(DesignsController.remove));

export default router;
