import bcrypt from 'bcrypt';
import { BaseHandler } from '@src/libs/base.handler.js';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';
import config from '@configs/app.config.js';

export class RegisterUserService extends BaseHandler {
  static sanitizeArgs(args = {}) {
    return { name: args.name, email: args.email, password: '***' };
  }

  async run() {
    const { User } = this.context.models;
    const { name, email, password } = this.args;
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ where: { email: normalizedEmail } });
    if (existing) throw new AppError(Errors.EMAIL_ALREADY_EXISTS, { traceId: this.traceId });

    const rounds = config.get('bcrypt.hashingRounds');
    try {
      const user = await User.create({
        name: String(name).trim(),
        email: normalizedEmail,
        password: await bcrypt.hash(password, rounds),
        role: 'partner',
        isActive: true
      }, { transaction: this.context.transaction });
      return user.toJSON();
    } catch (error) {
      if (error.name === 'SequelizeUniqueConstraintError') {
        throw new AppError(Errors.EMAIL_ALREADY_EXISTS, { traceId: this.traceId });
      }
      throw error;
    }
  }
}
