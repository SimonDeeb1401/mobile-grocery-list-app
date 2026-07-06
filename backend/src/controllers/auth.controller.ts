import bcrypt from 'bcryptjs';
import { ApiError } from '../lib/errors';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../lib/jwt';
import { User, type IUser } from '../models/User';

const BCRYPT_ROUNDS = 10;

export interface AuthResult {
  user: { id: string; name: string; email: string };
  accessToken: string;
  refreshToken: string;
}

function toAuthResult(user: Pick<IUser, '_id' | 'name' | 'email'>): AuthResult {
  const id = user._id.toString();
  return {
    user: { id, name: user.name, email: user.email },
    accessToken: signAccessToken(id),
    refreshToken: signRefreshToken(id),
  };
}

export async function register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
  const email = input.email.toLowerCase().trim();
  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await User.create({ name: input.name, email, passwordHash });
  return toAuthResult(user);
}

export async function login(input: { email: string; password: string }): Promise<AuthResult> {
  const email = input.email.toLowerCase().trim();
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  return toAuthResult(user);
}

export async function refresh(refreshToken: string): Promise<AuthResult> {
  const payload = verifyRefreshToken(refreshToken);
  const user = await User.findById(payload.sub);
  if (!user) {
    throw ApiError.unauthorized('User no longer exists');
  }
  // Rotation: every refresh returns a new refresh token as well.
  return toAuthResult(user);
}
