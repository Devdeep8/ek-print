// src/services/auth/refreshUserToken.service.js
import jwt from 'jsonwebtoken';
import config from '@configs/app.config.js';
import { BaseHandler } from '@src/libs/base.handler.js';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';
import { signAccessToken, signRefreshToken } from '@src/services/auth/authToken.util.js';

export class RefreshUserTokenService extends BaseHandler {
  // Never log tokens
  static sanitizeArgs (args = {}) {
    return { refreshToken: '***' };
  }

  /**
   * Exchange a valid refresh token for a fresh access + refresh token pair.
   */
  async run () {
    const { User } = this.context.models;
    const { refreshToken } = this.args;

    let payload;
    try {
      payload = jwt.verify(refreshToken, config.get('jwt.refreshTokenSecret'));
    } catch (error) {
      throw new AppError(Errors.INVALID_TOKEN, { traceId: this.traceId });
    }

    if (payload.type !== 'refresh') {
      throw new AppError(Errors.INVALID_TOKEN, { traceId: this.traceId });
    }

    const user = await User.findByPk(payload.sub);
    if (!user || !user.isActive) {
      throw new AppError(Errors.UNAUTHORIZED, { traceId: this.traceId });
    }

    // Stale refresh token (version bumped) cannot mint new tokens
    if ((payload.ver ?? 0) !== Number(user.tokenVersion ?? 0)) {
      throw new AppError(Errors.INVALID_TOKEN, { traceId: this.traceId });
    }

    return {
      user: user.toJSON(),
      accessToken: signAccessToken(user),
      refreshToken: signRefreshToken(user)
    };
  }
}
