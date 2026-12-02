import crypto from 'crypto';
import axios from 'axios';
import config from '@configs/app.config.js';
import { AppError } from '@src/errors/app.error.js';
import { Logger } from '@src/utils/logger.js';

const UPLOAD_TIMEOUT_MS = 30000;
const IMAGE_RULES = {
  ALLOWED_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  MAX_SIZE_BYTES: 6 * 1024 * 1024,
  DEFAULT_FOLDER: 'ek-print/design-assets'
};

class CloudinaryService {
  get cloudName() {
    return config.get('cloudinary.cloudName');
  }

  get apiKey() {
    return config.get('cloudinary.apiKey');
  }

  get apiSecret() {
    return config.get('cloudinary.apiSecret');
  }

  get isConfigured() {
    return Boolean(this.cloudName && this.apiKey && this.apiSecret);
  }

  signParams(params) {
    const toSign = Object.keys(params)
      .filter((key) => params[key] !== undefined && params[key] !== '')
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&');
    return crypto.createHash('sha1').update(toSign + this.apiSecret).digest('hex');
  }

  async uploadImage({ buffer, mimetype, filename, folder = IMAGE_RULES.DEFAULT_FOLDER }) {
    if (!this.isConfigured) {
      throw AppError.internal('Cloudinary is not configured');
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = this.signParams({ folder, timestamp });
    const form = new FormData();
    form.append('file', new Blob([buffer], { type: mimetype }), filename);
    form.append('api_key', this.apiKey);
    form.append('timestamp', String(timestamp));
    form.append('folder', folder);
    form.append('signature', signature);

    try {
      const { data } = await axios.post(
        `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`,
        form,
        { timeout: UPLOAD_TIMEOUT_MS }
      );
      return {
        url: data.secure_url,
        publicId: data.public_id,
        width: data.width,
        height: data.height,
        bytes: data.bytes
      };
    } catch (error) {
      Logger.error('Cloudinary design image upload failed', { message: error.message });
      throw AppError.internal('Image upload failed');
    }
  }

  async downloadImage(url) {
    let imageUrl;
    try {
      imageUrl = new URL(url);
    } catch {
      throw AppError.internal('Stored design image URL is invalid');
    }

    if (
      imageUrl.protocol !== 'https:' ||
      imageUrl.hostname !== 'res.cloudinary.com' ||
      !imageUrl.pathname.startsWith(`/${this.cloudName}/image/upload/`)
    ) {
      throw AppError.internal('Stored design image URL is invalid');
    }

    try {
      const { data, headers } = await axios.get(imageUrl.toString(), {
        responseType: 'arraybuffer',
        timeout: UPLOAD_TIMEOUT_MS,
        maxContentLength: IMAGE_RULES.MAX_SIZE_BYTES
      });
      return { content: Buffer.from(data), contentType: headers['content-type'] };
    } catch (error) {
      Logger.error('Cloudinary design image download failed', { message: error.message });
      throw AppError.internal('Could not load the design image');
    }
  }

  async deleteImage(publicId) {
    if (!publicId || !this.isConfigured) return false;

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = this.signParams({ public_id: publicId, timestamp });
    const form = new FormData();
    form.append('api_key', this.apiKey);
    form.append('timestamp', String(timestamp));
    form.append('public_id', publicId);
    form.append('signature', signature);

    try {
      const { data } = await axios.post(
        `https://api.cloudinary.com/v1_1/${this.cloudName}/image/destroy`,
        form,
        { timeout: UPLOAD_TIMEOUT_MS }
      );
      return data?.result === 'ok';
    } catch (error) {
      Logger.error('Cloudinary design image cleanup failed', { publicId, message: error.message });
      return false;
    }
  }
}

export const cloudinaryService = new CloudinaryService();
export { CloudinaryService, IMAGE_RULES };
export default cloudinaryService;
