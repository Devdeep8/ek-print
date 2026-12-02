import { sendResponse } from '@src/helpers/response.helpers.js';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';
import cloudinaryService from '@src/services/designs/cloudinary.service.js';
import {
  createDesignProject,
  deleteDesignProject,
  getDesignAsset,
  getDesignProject,
  listDesignProjects,
  saveDesignAsset,
  updateDesignProject
} from '@src/services/designs/designProject.service.js';

class DesignsController {
  static async list(req, res, next) {
    sendResponse({ req, res, next }, await listDesignProjects(req.query, req.context), 'Designs retrieved');
  }

  static async create(req, res, next) {
    const design = await createDesignProject(req.body, req.context);
    res.status(201);
    sendResponse({ req, res, next }, design, 'Design created');
  }

  static async get(req, res, next) {
    sendResponse({ req, res, next }, await getDesignProject(req.params.id, req.context), 'Design retrieved');
  }

  static async update(req, res, next) {
    sendResponse({ req, res, next }, await updateDesignProject(req.params.id, req.body, req.context), 'Design saved');
  }

  static async remove(req, res, next) {
    await deleteDesignProject(req.params.id, req.context);
    sendResponse({ req, res, next }, {}, 'Design deleted');
  }

  static async uploadAsset(req, res, next) {
    const asset = await saveDesignAsset(req.file, req.context);
    res.status(201);
    sendResponse({ req, res, next }, asset, 'Image uploaded');
  }

  static async getAsset(req, res, next) {
    const asset = await getDesignAsset(req.params.assetId, req.context);
    if (!asset) {
      return next(new AppError(Errors.NOT_FOUND, { traceId: req.context.traceId, message: 'Image not found' }));
    }
    const image = asset.url
      ? await cloudinaryService.downloadImage(asset.url)
      : { content: asset.content, contentType: asset.mimeType };
    res.type(image.contentType || asset.mimeType);
    res.set({
      'Cache-Control': 'private, max-age=3600, immutable',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      ETag: `"${asset.sha256}"`
    });
    res.send(image.content);
  }
}

export default DesignsController;
