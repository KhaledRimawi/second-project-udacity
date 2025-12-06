import { Request, Response } from "express";
import { User, IUser } from "../models/User";
import { generateToken } from "../helpers/jwt";
import { parseId, ValidationError } from "../utils/validators";

/**
 * User Controller
 * Handles all HTTP requests related to user operations
 */
type IdParams = { id: string };

export class UserController {
  constructor(private userModel: User) {}

  /**
   * Get all users
   * GET /api/users
   * Requires authentication
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const users = await this.userModel.getAll();
      res.json(users);
    } catch (error) {
      console.error("Error getting all users:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Get user by ID
   * GET /api/users/:id
   * Requires authentication
   */
  async getById(req: Request<IdParams>, res: Response): Promise<void> {
    try {
      const id = parseId(req.params?.id, "user");
      const user = await this.userModel.getById(id);
      
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      
      res.json(user);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ message: error.message });
        return;
      }
      console.error("Error getting user by ID:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Create a new user (Registration)
   * POST /api/users
   * No authentication required
   * Returns user object with JWT token
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { firstName, lastName, password } = req.body;

      // Validate required fields
      if (!firstName || !lastName || !password) {
        res.status(400).json({ 
          message: "Missing required fields: firstName, lastName, password" 
        });
        return;
      }

      // Check if user already exists
      const userExists = await this.userModel.existsByFirstName(firstName);
      if (userExists) {
        res.status(409).json({ 
          message: "User with this firstName already exists" 
        });
        return;
      }

      const newUser = await this.userModel.create(req.body);

      const token = generateToken({
        id: newUser.id!,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
      });

      res.status(201).json({
        user: {
          id: newUser.id,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
        },
        token: token,
      });
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Update user information
   * PUT /api/users/:id
   * Requires authentication
   */
  async update(req: Request<IdParams>, res: Response): Promise<void> {
    try {
      const id = parseId(req.params?.id, "user");
      const updated = await this.userModel.update(id, req.body);
      
      if (!updated) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      
      res.json({
        id: updated.id,
        firstName: updated.firstName,
        lastName: updated.lastName,
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ message: error.message });
        return;
      }
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Delete user
   * DELETE /api/users/:id
   * Requires authentication
   */
  async delete(req: Request<IdParams>, res: Response): Promise<void> {
    try {
      const id = parseId(req.params?.id, "user");
      const deleted = await this.userModel.delete(id);
      
      if (!deleted) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ message: error.message });
        return;
      }
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Authenticate user (Login)
   * POST /api/users/login
   * No authentication required
   * Returns user object with JWT token
   */
  async authenticateUser(req: Request, res: Response): Promise<void> {
    try {
      const { firstName, password } = req.body;

      // Validate required fields
      if (!firstName || !password) {
        res.status(400).json({ 
          message: "Missing required fields: firstName, password" 
        });
        return;
      }

      const user = await this.userModel.authenticate(firstName, password);

      if (!user) {
        res.status(401).json({ message: "Invalid credentials" });
        return;
      }

      const token = generateToken({
        id: user.id!,
        firstName: user.firstName,
        lastName: user.lastName,
      });

      res.json({
        message: "Login successful",
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
        },
        token: token,
      });
    } catch (err) {
      console.error("Error authenticating user:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  }
}
