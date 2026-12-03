import { sendResponse } from '@src/helpers/response.helpers.js';
import {
  GetPublicContentPageService,
  CreatePublicEnquiryService,
  ListPublicBannersService,
  ListPublicContentPagesService
} from '@src/services/publicContent.service.js';

class PublicContentController {
  static async listBanners(req, res, next) {
    const result = await ListPublicBannersService.execute(req.query, req.context);
    sendResponse({ req, res, next }, result, 'Banners retrieved successfully');
  }

  static async listPages(req, res, next) {
    const result = await ListPublicContentPagesService.execute({}, req.context);
    sendResponse({ req, res, next }, result, 'Content pages retrieved successfully');
  }

  static async getPage(req, res, next) {
    const result = await GetPublicContentPageService.execute(req.params, req.context);
    sendResponse({ req, res, next }, result, 'Content page retrieved successfully');
  }

  static async createEnquiry(req, res, next) {
    const result = await CreatePublicEnquiryService.execute(req.body, req.context);
    sendResponse({ req, res, next }, result, 'Your enquiry has been received');
  }
}

export default PublicContentController;
