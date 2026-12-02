export const designIdParamsSchema = {
  type: 'object',
  required: ['id'],
  additionalProperties: false,
  properties: { id: { type: 'string', format: 'uuid' } }
};

export const designAssetIdParamsSchema = {
  type: 'object',
  required: ['assetId'],
  additionalProperties: false,
  properties: { assetId: { type: 'string', format: 'uuid' } }
};

export const designListQuerySchema = {
  type: 'object',
  additionalProperties: false,
  properties: { productId: { type: 'string', format: 'uuid' } }
};

export const createDesignSchema = {
  type: 'object',
  required: ['productId', 'name', 'schemaVersion', 'documentJson'],
  additionalProperties: false,
  properties: {
    productId: { type: 'string', format: 'uuid' },
    name: { type: 'string', minLength: 1, maxLength: 160 },
    schemaVersion: { type: 'integer', minimum: 1, maximum: 10 },
    documentJson: { type: 'object' }
  }
};

export const updateDesignSchema = {
  type: 'object',
  required: ['name', 'expectedRevision', 'documentJson'],
  additionalProperties: false,
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 160 },
    expectedRevision: { type: 'integer', minimum: 1 },
    documentJson: { type: 'object' }
  }
};
