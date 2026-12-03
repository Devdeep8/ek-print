export const createEnquirySchema = {
  bodySchema: {
    type: 'object',
    required: ['name', 'phone', 'message'],
    additionalProperties: false,
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 150, pattern: '\\S' },
      email: { type: 'string', format: 'email', maxLength: 255 },
      phone: { type: 'string', minLength: 7, maxLength: 20, pattern: '\\S' },
      subject: { type: 'string', maxLength: 200 },
      message: { type: 'string', minLength: 1, maxLength: 10000, pattern: '\\S' }
    }
  }
};
