import { Op } from 'sequelize';
import sanitizeHtml from 'sanitize-html';
import { BaseHandler } from '@src/libs/base.handler.js';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';

const CONTENT_SANITIZER_OPTIONS = {
  allowedTags: [
    'a', 'blockquote', 'br', 'code', 'em', 'h2', 'h3', 'li', 'ol',
    'p', 'pre', 's', 'strong', 'ul'
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel']
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' })
  }
};

const sanitizeContent = (content) => (
  typeof content === 'string' ? sanitizeHtml(content, CONTENT_SANITIZER_OPTIONS) : ''
);

const safeWebUrl = (value) => {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const url = value.trim();
  try {
    const parsed = new URL(url, 'https://ek-print.invalid');
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    if (parsed.origin === 'https://ek-print.invalid' && !url.startsWith('/')) return null;
    return url;
  } catch {
    return null;
  }
};

const safeImageUrl = (value) => {
  const url = safeWebUrl(value);
  if (!url) return null;
  return new URL(url, 'https://ek-print.invalid').protocol === 'https:' ? url : null;
};

export class ListPublicBannersService extends BaseHandler {
  async run() {
    const { Banner } = this.context.models;
    const now = new Date();
    const placement = this.args.placement || 'home';
    const banners = await Banner.findAll({
      where: {
        placement,
        isActive: true,
        [Op.and]: [
          { [Op.or]: [{ startsAt: null }, { startsAt: { [Op.lte]: now } }] },
          { [Op.or]: [{ endsAt: null }, { endsAt: { [Op.gte]: now } }] }
        ]
      },
      attributes: [
        'id', 'title', 'subtitle', 'content', 'imageUrl', 'mobileImageUrl',
        'linkUrl', 'placement', 'sortOrder'
      ],
      order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']]
    });

    return banners.flatMap((banner) => {
      const item = banner.toJSON();
      const imageUrl = safeImageUrl(item.imageUrl);
      if (!imageUrl) return [];
      return [{
        ...item,
        imageUrl,
        mobileImageUrl: safeImageUrl(item.mobileImageUrl),
        subtitle: sanitizeContent(item.subtitle),
        content: sanitizeContent(item.content),
        linkUrl: safeWebUrl(item.linkUrl)
      }];
    });
  }
}

export class ListPublicContentPagesService extends BaseHandler {
  async run() {
    const { ContentPage } = this.context.models;
    const pages = await ContentPage.findAll({
      where: {
        status: 'published',
        [Op.or]: [{ publishedAt: null }, { publishedAt: { [Op.lte]: new Date() } }]
      },
      attributes: ['id', 'title', 'slug', 'metaTitle', 'metaDescription'],
      order: [['publishedAt', 'DESC'], ['title', 'ASC']]
    });
    return pages;
  }
}

export class GetPublicContentPageService extends BaseHandler {
  async run() {
    const { ContentPage } = this.context.models;
    const now = new Date();
    const page = await ContentPage.findOne({
      where: {
        slug: this.args.slug,
        status: 'published',
        [Op.or]: [{ publishedAt: null }, { publishedAt: { [Op.lte]: now } }]
      },
      attributes: ['id', 'title', 'slug', 'content', 'metaTitle', 'metaDescription', 'publishedAt']
    });

    if (!page) {
      throw new AppError(Errors.NOT_FOUND, {
        traceId: this.traceId,
        message: 'Content page not found'
      });
    }

    const item = page.toJSON();
    return { ...item, content: sanitizeContent(item.content) };
  }
}

export class CreatePublicEnquiryService extends BaseHandler {
  async run() {
    const { Enquiry } = this.context.models;
    const enquiry = await Enquiry.create({
      name: this.args.name.trim(),
      email: this.args.email?.trim().toLowerCase() || null,
      phone: this.args.phone.trim(),
      subject: this.args.subject?.trim() || null,
      message: this.args.message.trim(),
      status: 'new'
    }, { transaction: this.t });
    return { id: enquiry.id };
  }
}
