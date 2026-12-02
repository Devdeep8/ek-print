// src/services/auth/loginUser.service.js
import bcrypt from 'bcrypt';
import { BaseHandler } from '@src/libs/base.handler.js';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';
import { emitEvent } from '@src/events/event.bus.js';
import { EVENTS } from '@src/events/event.types.js';
import { signAccessToken, signRefreshToken } from '@src/services/auth/authToken.util.js';

export class LoginUserService extends BaseHandler {
  // Never write credentials to logs
  static sanitizeArgs (args = {}) {
    return { email: args.email, password: '***' };
  }

  /**
   * Authenticate a user with email + password and issue JWT tokens.
   */
  async run () {
    const { User } = this.context.models;
    const { email, password } = this.args;

    const user = await User.findOne({
      where: { email: String(email).trim().toLowerCase() }
    });

    // Same error for unknown email and wrong password to prevent user enumeration
    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      emitEvent(EVENTS.AUTH_LOGIN_FAILED, { actorId: null, actorType: 'user', actorEmail: email }, this.context);
      throw new AppError(Errors.INVALID_CREDENTIALS, { traceId: this.traceId });
    }

    if (!user.isActive) {
      emitEvent(EVENTS.AUTH_LOGIN_FAILED, { actorId: user.id, actorType: 'user', actorEmail: user.email }, this.context);
      throw new AppError(Errors.FORBIDDEN, {
        traceId: this.traceId,
        message: 'This account has been deactivated'
      });
    }

    user.lastLoginAt = new Date();
    await user.save({ fields: ['lastLoginAt'] });

    emitEvent(EVENTS.AUTH_LOGIN_SUCCEEDED, { actorId: user.id, actorType: 'user', actorEmail: user.email }, this.context);

    return {
      user: user.toJSON(), // password hash stripped by the model's toJSON
      accessToken: signAccessToken(user),
      refreshToken: signRefreshToken(user)
    };
  }
}
