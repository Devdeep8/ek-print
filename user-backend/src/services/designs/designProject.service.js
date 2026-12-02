import { createHash, randomUUID } from 'crypto';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';
import cloudinaryService, { IMAGE_RULES } from '@src/services/designs/cloudinary.service.js';
import { Logger } from '@src/utils/logger.js';

const MAX_DOCUMENT_BYTES = 1_000_000;

function assertDocumentSize(documentJson, traceId) {
  const bytes = Buffer.byteLength(JSON.stringify(documentJson));
  if (bytes > MAX_DOCUMENT_BYTES) {
    throw AppError.validation('Design is too large to save. Remove unused objects or large embedded data.', { traceId });
  }
}

function safeProject(project) {
  const { documentJson, ...metadata } = project.toJSON();
  return { ...metadata, documentJson };
}

export async function listDesignProjects({ productId }, context) {
  const projects = await context.models.DesignProject.findAll({
    where: { userId: context.userId, ...(productId ? { productId } : {}) },
    attributes: ['id', 'productId', 'name', 'schemaVersion', 'revision', 'createdAt', 'updatedAt'],
    order: [['updatedAt', 'DESC']],
    limit: 100
  });
  return projects;
}

export async function createDesignProject({ productId, name, schemaVersion, documentJson }, context) {
  assertDocumentSize(documentJson, context.traceId);
  const product = await context.models.Product.findOne({ where: { id: productId, isActive: true } });
  if (!product) throw new AppError(Errors.PRODUCT_NOT_FOUND, { traceId: context.traceId });

  const project = await context.models.DesignProject.create({
    id: randomUUID(),
    userId: context.userId,
    productId,
    name: name.trim(),
    schemaVersion,
    revision: 1,
    documentJson
  }, { transaction: context.transaction });
  return safeProject(project);
}

export async function getDesignProject(id, context) {
  const project = await context.models.DesignProject.findOne({ where: { id, userId: context.userId } });
  if (!project) throw new AppError(Errors.NOT_FOUND, { traceId: context.traceId, message: 'Design not found' });
  return safeProject(project);
}

export async function updateDesignProject(id, { name, expectedRevision, documentJson }, context) {
  assertDocumentSize(documentJson, context.traceId);
  const Project = context.models.DesignProject;
  const [updated] = await Project.update({
    name: name.trim(),
    documentJson,
    revision: expectedRevision + 1
  }, {
    where: { id, userId: context.userId, revision: expectedRevision },
    transaction: context.transaction
  });

  if (updated !== 1) {
    const exists = await Project.findOne({ where: { id, userId: context.userId }, attributes: ['id', 'revision'] });
    if (!exists) throw new AppError(Errors.NOT_FOUND, { traceId: context.traceId, message: 'Design not found' });
    throw new AppError(Errors.CONFLICT, {
      traceId: context.traceId,
      message: 'This design changed in another session. Reload before saving again.'
    });
  }
  return getDesignProject(id, context);
}

export async function deleteDesignProject(id, context) {
  const deleted = await context.models.DesignProject.destroy({
    where: { id, userId: context.userId },
    transaction: context.transaction
  });
  if (!deleted) throw new AppError(Errors.NOT_FOUND, { traceId: context.traceId, message: 'Design not found' });
}

function detectMimeType(buffer) {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export async function saveDesignAsset(file, context) {
  if (!file) throw AppError.validation('Choose an image to upload.', { traceId: context.traceId });
  if (file.size > IMAGE_RULES.MAX_SIZE_BYTES) throw AppError.validation('Images must be 6 MB or smaller.', { traceId: context.traceId });
  const mimeType = detectMimeType(file.buffer);
  if (!mimeType || !IMAGE_RULES.ALLOWED_MIME_TYPES.includes(mimeType) || mimeType !== file.mimetype) {
    throw AppError.validation('Upload a valid JPEG, PNG, or WebP image.', { traceId: context.traceId });
  }

  const assetId = randomUUID();
  const sha256 = createHash('sha256').update(file.buffer).digest('hex');
  const fileName = file.originalname.replace(/[\r\n\\/]/g, '_').slice(0, 255) || 'image';
  const uploaded = await cloudinaryService.uploadImage({
    buffer: file.buffer,
    mimetype: mimeType,
    filename: fileName
  });
  let asset;
  try {
    asset = await context.models.DesignAsset.create({
      id: assetId,
      userId: context.userId,
      fileName,
      mimeType,
      byteSize: file.size,
      sha256,
      cloudinaryPublicId: uploaded.publicId,
      url: uploaded.url,
      content: null
    }, { transaction: context.transaction });
  } catch (error) {
    const deleted = await cloudinaryService.deleteImage(uploaded.publicId);
    if (!deleted) Logger.warn('Failed to clean up unrecorded Cloudinary design image', { publicId: uploaded.publicId });
    throw error;
  }

  return {
    id: asset.id,
    fileName: asset.fileName,
    mimeType: asset.mimeType,
    byteSize: asset.byteSize,
    url: `/api/v1/designs/assets/${asset.id}`
  };
}

export async function getDesignAsset(id, context) {
  return context.models.DesignAsset.unscoped().findOne({
    where: { id, userId: context.userId },
    attributes: ['id', 'mimeType', 'content', 'sha256', 'url']
  });
}
