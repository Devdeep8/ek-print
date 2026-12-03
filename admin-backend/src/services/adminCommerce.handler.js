import { Op } from 'sequelize';
import { BaseHandler } from '@src/libs/base.handler.js';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';
import { emitEvent } from '@src/events/event.bus.js';
import { EVENTS } from '@src/events/event.types.js';

const slugify = (value) => String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const modelFor = (context, resource) => context.models[resource];
const actor = (context) => ({ actorId: context?.adminId || null, actorType: 'admin_user', actorEmail: context?.admin?.email || null });

export class AdminListHandler extends BaseHandler {
  async run() {
    const { resource, modelName, page=1, limit=20, q='', status, isActive, channelType } = this.args;
    const Model = modelFor(this.context, modelName);
    if (!Model) throw new AppError(Errors.NOT_FOUND, { traceId: this.traceId });
    const where = {};
    if (q) {
      const searchable = ['name','title','subject','email','phone','sku','slug','eventKey','trackingNumber','orderNo'].filter(k => Model.rawAttributes[k]);
      if (searchable.length) where[Op.or] = searchable.map(k => ({ [k]: { [Op.iLike]: `%${q}%` } }));
    }
    if (status) where.status = status;
    if (isActive !== undefined) where.isActive = isActive === 'true' || isActive === true;
    if (channelType && Model.rawAttributes.channelType) where.channelType = channelType;
    const { rows, count } = await Model.findAndCountAll({
      where, limit: Number(limit), offset: (Number(page)-1)*Number(limit),
      order: [['createdAt','DESC']], transaction: this.t
    });
    return { items: rows, pagination: { page:Number(page), limit:Number(limit), total:count, totalPages:Math.ceil(count/Number(limit)) } };
  }
}

export class AdminGetHandler extends BaseHandler {
  async run() {
    const Model = modelFor(this.context, this.args.modelName);
    const row = await Model.findByPk(this.args.id, { transaction: this.t });
    if (!row) throw new AppError(Errors.NOT_FOUND, { traceId: this.traceId });
    return row;
  }
}

export class AdminCreateHandler extends BaseHandler {
  async run() {
    const { modelName, resource, ...payload } = this.args;
    const Model = modelFor(this.context, modelName);
    if (!Model) throw new AppError(Errors.NOT_FOUND, { traceId: this.traceId });
    if (typeof payload.channelConfig === 'string') payload.channelConfig = JSON.parse(payload.channelConfig || '{}');
    if (typeof payload.variables === 'string') payload.variables = JSON.parse(payload.variables || '[]');
    for (const key of ['specJson', 'imagesJson']) {
      if (typeof payload[key] === 'string') payload[key] = JSON.parse(payload[key] || (key === 'imagesJson' ? '[]' : '{}'));
    }
    if (typeof payload.artworkMethods === 'string') payload.artworkMethods = payload.artworkMethods.split(',').map(value => value.trim()).filter(Boolean);
    if (payload.name && payload.slug === undefined && ['Category','Product','Banner'].includes(modelName)) payload.slug = slugify(payload.name);
    if (modelName === 'ContentPage' && !payload.slug && payload.title) payload.slug = slugify(payload.title);
    if (modelName === 'ContentPage' && payload.status === 'published' && !payload.publishedAt) payload.publishedAt = new Date();
    const row = await Model.create(payload, { transaction: this.t });
    emitEvent(EVENTS.ENTITY_CREATED, { entity: resource, entityId: row.id, ...actor(this.context), after: row.toJSON() }, this.context);
    return row;
  }
}

export class AdminUpdateHandler extends BaseHandler {
  async run() {
    const { id, modelName, resource, ...payload } = this.args;
    const Model = modelFor(this.context, modelName);
    const row = await Model.findByPk(id, { transaction: this.t });
    if (!row) throw new AppError(Errors.NOT_FOUND, { traceId: this.traceId });
    const before = row.toJSON();
    if (typeof payload.channelConfig === 'string') payload.channelConfig = JSON.parse(payload.channelConfig || '{}');
    if (typeof payload.variables === 'string') payload.variables = JSON.parse(payload.variables || '[]');
    for (const key of ['specJson', 'imagesJson']) {
      if (typeof payload[key] === 'string') payload[key] = JSON.parse(payload[key] || (key === 'imagesJson' ? '[]' : '{}'));
    }
    if (typeof payload.artworkMethods === 'string') payload.artworkMethods = payload.artworkMethods.split(',').map(value => value.trim()).filter(Boolean);
    if (payload.name && payload.slug === undefined) payload.slug = slugify(payload.name);
    if (modelName === 'ContentPage' && payload.slug === '' && payload.title) payload.slug = slugify(payload.title);
    if (modelName === 'ContentPage' && payload.status === 'published' && !payload.publishedAt) payload.publishedAt = new Date();
    await row.update(payload, { transaction: this.t });
    emitEvent(EVENTS.ENTITY_UPDATED, { entity: resource, entityId: row.id, ...actor(this.context), before, after: row.toJSON() }, this.context);
    return row;
  }
}

export class AdminDeleteHandler extends BaseHandler {
  async run() {
    const { id, modelName, resource } = this.args;
    const Model = modelFor(this.context, modelName);
    const row = await Model.findByPk(id, { transaction: this.t });
    if (!row) throw new AppError(Errors.NOT_FOUND, { traceId: this.traceId });
    const before = row.toJSON();
    await row.destroy({ transaction: this.t });
    emitEvent(EVENTS.ENTITY_DELETED, { entity: resource, entityId: id, ...actor(this.context), before }, this.context);
    return { id };
  }
}

export class AdminBulkProductImportHandler extends BaseHandler {
  async run() {
    const { rows } = this.args;
    const { Product, Category } = this.context.models;
    let created = 0, updated = 0, failed = 0;
    const errors = [];
    for (let index = 0; index < rows.length; index++) {
      try {
        const row = rows[index];
        const name = row.name?.trim();
        if (!name) throw new Error('name is required');
        const data = {
          name,
          slug: row.slug?.trim() || slugify(name),
          description: row.description?.trim() || null,
          specJson: row.spec_json ? JSON.parse(row.spec_json) : null,
          baseImage: row.base_image?.trim() || null,
          imagesJson: row.images_json ? JSON.parse(row.images_json) : [],
          artworkMethods: row.artwork_methods ? row.artwork_methods.split('|').map(value => value.trim()).filter(Boolean) : ['upload', 'design_assistance'],
          leadTimeDaysMin: Number(row.lead_time_days_min || 3),
          leadTimeDaysMax: Number(row.lead_time_days_max || 7),
          isActive: String(row.is_active ?? 'true').toLowerCase() !== 'false',
          isFeatured: String(row.is_featured ?? 'false').toLowerCase() === 'true',
        };
        const category = row.category_id
          ? await Category.findByPk(row.category_id.trim(), { transaction: this.t })
          : row.category_slug
            ? await Category.findOne({ where: { slug: row.category_slug.trim() }, transaction: this.t })
            : null;
        if (!category) throw new Error('category_slug or category_id must identify an existing category');
        data.categoryId = category.id;
        const existing = row.sku
          ? await Product.findOne({ where: { [Op.or]: [{ sku: row.sku }, { slug: data.slug }] }, transaction: this.t })
          : await Product.findOne({ where: { slug: data.slug }, transaction: this.t });
        if (existing) { await existing.update(data, { transaction: this.t }); updated++; } else { await Product.create(data, { transaction: this.t }); created++; }
      } catch (error) { failed++; errors.push({ row: index + 2, message: error.message }); }
    }
    return { created, updated, failed, errors };
  }
}
