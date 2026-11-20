// src/services/auth/authToken.util.js
// Shared JWT signers for the auth services.
import jwt from 'jsonwebtoken';
import config from '@configs/app.config.js';

// Tokens embed the user's token_version. Bumping the column (e.g. an admin
// changes the role) invalidates every outstanding token instantly — the
// user is logged out of the app and logs back in with the new role.
export const signAccessToken = (user) => jwt.sign(
  { sub: user.id, email: user.email, type: 'access', ver: user.tokenVersion ?? 0 },
  config.get('jwt.loginTokenSecret'),
  { expiresIn: config.get('jwt.loginTokenExpiry') }
);

export const signRefreshToken = (user) => jwt.sign(
  { sub: user.id, type: 'refresh', ver: user.tokenVersion ?? 0 },
  config.get('jwt.refreshTokenSecret'),
  { expiresIn: config.get('jwt.refreshTokenExpiry') }
);
