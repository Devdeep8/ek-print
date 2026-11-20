// src/services/auth/getUserProfile.service.js
import { BaseHandler } from '@src/libs/base.handler.js';

export class GetUserProfileService extends BaseHandler {
  /**
   * Return the authenticated user attached to the request context by authMiddleware.
   */
  async run () {
    const { user } = this.context;
    return user?.toJSON ? user.toJSON() : user;
  }
}
