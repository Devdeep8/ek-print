import { Router } from 'express';
import PublicContentController from '@controllers/publicContent.controller.js';
import contextMiddleware from '@src/rest-resources/middlewares/context.middleware.js';
import asyncHandler from '@src/utils/async-handler.js';
import requestValidationMiddleware from '@src/rest-resources/middlewares/requestValidation.middleware.js';
import rateLimitMiddleware from '@src/rest-resources/middlewares/rateLimit.middleware.js';
import { createEnquirySchema } from '@src/json-schemas/publicContent/enquiry.schema.js';

const router = Router();
const enquiryRateLimit = rateLimitMiddleware({
  points: 5,
  duration: 900,
  keyPrefix: 'public-enquiry',
  errorMessage: 'Too many enquiry submissions. Please try again later.'
});

router.get('/banners', contextMiddleware(false), asyncHandler(PublicContentController.listBanners));
router.get('/pages', contextMiddleware(false), asyncHandler(PublicContentController.listPages));
router.get('/pages/:slug', contextMiddleware(false), asyncHandler(PublicContentController.getPage));
router.post(
  '/enquiries',
  contextMiddleware(true),
  enquiryRateLimit,
  requestValidationMiddleware(createEnquirySchema),
  asyncHandler(PublicContentController.createEnquiry)
);

export default router;
