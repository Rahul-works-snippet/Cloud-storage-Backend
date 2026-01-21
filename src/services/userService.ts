import db from '../lib/db.js';
import { hashPassword, comparePasswords } from '../utils/auth.js';
import { AppError } from '../middleware/errorHandler.js';

export interface User {
  id: string;
  email: string;
  name?: string;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateUserInput {
  email: string;
  password: string;
  name: string;
}

export class UserService {
  async createUser(input: CreateUserInput): Promise<User> {
    const existingUser = await db.oneOrNone('SELECT id FROM users WHERE email = $1', [
      input.email,
    ]);

    if (existingUser) {
      throw new AppError('Email already exists', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await hashPassword(input.password);

    const user = await db.one(
      `INSERT INTO users (email, password_hash, name) 
       VALUES ($1, $2, $3) 
       RETURNING id, email, name, image_url, created_at, updated_at`,
      [input.email, passwordHash, input.name]
    );

    return user;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return db.oneOrNone('SELECT * FROM users WHERE email = $1', [email]);
  }

  async getUserById(id: string): Promise<User | null> {
    return db.oneOrNone('SELECT id, email, name, image_url, created_at, updated_at FROM users WHERE id = $1', [
      id,
    ]);
  }

  async verifyPassword(email: string, password: string): Promise<User> {
    const user = await db.oneOrNone(
      'SELECT id, email, password_hash, name, image_url, created_at, updated_at FROM users WHERE email = $1',
      [email]
    );

    if (!user) {
      throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    const isPasswordValid = await comparePasswords(password, user.password_hash);

    if (!isPasswordValid) {
      throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const fields: string[] = [];
    const values: any[] = [id];
    let paramCount = 2;

    if (updates.name) {
      fields.push(`name = $${paramCount++}`);
      values.push(updates.name);
    }

    if (updates.image_url) {
      fields.push(`image_url = $${paramCount++}`);
      values.push(updates.image_url);
    }

    if (fields.length === 0) {
      return this.getUserById(id) as Promise<User>;
    }

    fields.push(`updated_at = NOW()`);

    const user = await db.one(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $1 RETURNING id, email, name, image_url, created_at, updated_at`,
      values
    );

    return user;
  }
}

export const userService = new UserService();
