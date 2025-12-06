import { Pool } from "pg";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";

dotenv.config();

/**
 * User interface representing user data structure
 */
export interface IUser {
  id?: number;
  firstName: string;
  lastName: string;
  password: string;
}

/**
 * User Model Class
 * Handles all database operations related to users
 * Including authentication, CRUD operations, and password hashing
 */
export class User {
  private readonly pepper: string;
  private readonly saltRounds: number;

  constructor(private pool: Pool) {
    this.pepper = process.env.BCRYPT_PASSWORD || "";
    this.saltRounds = parseInt(process.env.SALT_ROUNDS || "10", 10);
  }

  /**
   * Hash password using bcrypt with pepper and salt
   * @param password - Plain text password
   * @returns Hashed password
   */
  private async hashPassword(password: string): Promise<string> {
    try {
      const saltedPassword = password + this.pepper;
      const salt = await bcrypt.genSalt(this.saltRounds);
      const hash = await bcrypt.hash(saltedPassword, salt);
      return hash;
    } catch (error) {
      throw new Error(`Password hashing failed: ${error}`);
    }
  }

  /**
   * Compare plain password with hashed password
   * @param password - Plain text password
   * @param hash - Hashed password from database
   * @returns Boolean indicating if passwords match
   */
  private async comparePassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    try {
      const saltedPassword = password + this.pepper;
      return await bcrypt.compare(saltedPassword, hash);
    } catch (error) {
      throw new Error(`Password comparison failed: ${error}`);
    }
  }

  /**
   * Get all users from database
   * @returns Array of all users (without password in production)
   */
  async getAll(): Promise<IUser[]> {
    try {
      const result = await this.pool.query(
        `SELECT
           id,
           "firstName",
           "lastName",
           "password"
         FROM users
         ORDER BY id ASC`,
      );
      return result.rows;
    } catch (error) {
      throw new Error(`Failed to fetch users: ${error}`);
    }
  }

  /**
   * Get user by ID
   * @param id - User ID
   * @returns User object or null if not found
   */
  async getById(id: number): Promise<IUser | null> {
    try {
      const result = await this.pool.query(
        `SELECT
           id,
           "firstName",
           "lastName",
           "password"
         FROM users
         WHERE id = $1`,
        [id],
      );
      return result.rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch user by ID ${id}: ${error}`);
    }
  }

  /**
   * Create a new user
   * @param user - User data
   * @returns Created user object
   */
  async create(user: IUser): Promise<IUser> {
    try {
      const hashedPassword = await this.hashPassword(user.password);
      const result = await this.pool.query(
        `INSERT INTO users ("firstName", "lastName", "password")
         VALUES ($1, $2, $3)
         RETURNING id, "firstName", "lastName", "password"`,
        [user.firstName, user.lastName, hashedPassword],
      );
      return result.rows[0];
    } catch (error) {
      throw new Error(`Failed to create user: ${error}`);
    }
  }

  /**
   * Update user information
   * @param id - User ID
   * @param user - Updated user data
   * @returns Updated user object or null if not found
   */
  async update(id: number, user: IUser): Promise<IUser | null> {
    try {
      const hashedPassword = await this.hashPassword(user.password);
      const result = await this.pool.query(
        `UPDATE users
         SET "firstName" = $1,
             "lastName"  = $2,
             "password"  = $3
         WHERE id = $4
         RETURNING id, "firstName", "lastName", "password"`,
        [user.firstName, user.lastName, hashedPassword, id],
      );
      return result.rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to update user ${id}: ${error}`);
    }
  }

  /**
   * Delete user by ID
   * @param id - User ID
   * @returns Boolean indicating success
   */
  async delete(id: number): Promise<boolean> {
    try {
      const result = await this.pool.query(
        "DELETE FROM users WHERE id = $1",
        [id],
      );
      return result.rowCount! > 0;
    } catch (error) {
      throw new Error(`Failed to delete user ${id}: ${error}`);
    }
  }

  /**
   * Authenticate user with firstName and password
   * @param firstName - User's first name
   * @param password - User's password
   * @returns User object if authentication successful, null otherwise
   */
  async authenticate(
    firstName: string,
    password: string,
  ): Promise<IUser | null> {
    try {
      const result = await this.pool.query(
        `SELECT id, "firstName", "lastName", "password"
         FROM users
         WHERE "firstName" = $1`,
        [firstName],
      );

      const user = result.rows[0];

      if (!user) {
        return null;
      }

      const isPasswordValid = await this.comparePassword(password, user.password);
      
      if (isPasswordValid) {
        return user;
      }

      return null;
    } catch (error) {
      throw new Error(`Authentication failed: ${error}`);
    }
  }

  /**
   * Check if user exists by firstName
   * @param firstName - User's first name
   * @returns Boolean indicating if user exists
   */
  async existsByFirstName(firstName: string): Promise<boolean> {
    try {
      const result = await this.pool.query(
        `SELECT EXISTS(SELECT 1 FROM users WHERE "firstName" = $1) as exists`,
        [firstName],
      );
      return result.rows[0].exists;
    } catch (error) {
      throw new Error(`Failed to check user existence: ${error}`);
    }
  }
}
