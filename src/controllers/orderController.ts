import { Request, Response } from "express";
import { Order } from "../models/Order";
import { parseId, ValidationError } from "../utils/validators";
import pool from "../config/database";

/**
 * Order Controller
 * Handles all HTTP requests related to order operations
 */
const orderModel = new Order(pool);

type UserIdParams = { userId: string };
type OrderIdParams = { id: string };

export class OrderController {
  /**
   * Get current (active) order for a user
   * GET /api/orders/user/:userId/current
   * Requires authentication
   */
  async getCurrentOrderByUser(req: Request<UserIdParams>, res: Response): Promise<void> {
    try {
      const userId = parseId(req.params?.userId, "user");
      const order = await orderModel.getCurrentOrderByUser(userId);
      
      if (!order) {
        res.status(404).json({ 
          message: "No active order found for this user" 
        });
        return;
      }
      
      res.json(order);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ message: error.message });
        return;
      }
      console.error("Error getting current order:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Get completed orders for a user
   * GET /api/orders/user/:userId/completed
   * Requires authentication
   */
  async getCompletedOrdersByUser(req: Request<UserIdParams>, res: Response): Promise<void> {
    try {
      const userId = parseId(req.params?.userId, "user");
      const orders = await orderModel.getCompletedOrdersByUser(userId);
      
      res.json(orders);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ message: error.message });
        return;
      }
      console.error("Error getting completed orders:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Create a new order
   * POST /api/orders
   * Body: { user_id: number }
   * Requires authentication
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { user_id } = req.body;

      if (!user_id) {
        res.status(400).json({ 
          message: "Missing required field: user_id" 
        });
        return;
      }

      if (typeof user_id !== "number" || user_id <= 0) {
        res.status(400).json({ 
          message: "user_id must be a positive number" 
        });
        return;
      }

      const order = await orderModel.create(user_id);
      
      res.status(201).json(order);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Add a product to an order
   * POST /api/orders/:id/products
   * Body: { product_id: number, quantity: number }
   * Requires authentication
   */
  async addProduct(req: Request<OrderIdParams>, res: Response): Promise<void> {
    try {
      const orderId = parseId(req.params?.id, "order");
      const { product_id, quantity } = req.body;

      if (!product_id || !quantity) {
        res.status(400).json({ 
          message: "Missing required fields: product_id, quantity" 
        });
        return;
      }

      if (typeof quantity !== "number" || quantity <= 0) {
        res.status(400).json({ 
          message: "Quantity must be a positive number" 
        });
        return;
      }

      if (typeof product_id !== "number" || product_id <= 0) {
        res.status(400).json({ 
          message: "product_id must be a positive number" 
        });
        return;
      }

      const orderProduct = await orderModel.addProduct(
        orderId, 
        product_id, 
        quantity
      );
      
      res.status(201).json(orderProduct);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ message: error.message });
        return;
      }
      
      // Handle specific error messages from the model
      if (error instanceof Error) {
        if (error.message.includes("not found")) {
          res.status(404).json({ message: error.message });
          return;
        }
        if (error.message.includes("not active")) {
          res.status(400).json({ message: error.message });
          return;
        }
      }
      
      console.error("Error adding product to order:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Update order status
   * PUT /api/orders/:id
   * Body: { status: string }
   * Requires authentication
   */
  async updateStatus(req: Request<OrderIdParams>, res: Response): Promise<void> {
    try {
      const orderId = parseId(req.params?.id, "order");
      const { status } = req.body;

      if (!status) {
        res.status(400).json({ 
          message: "Missing required field: status" 
        });
        return;
      }

      if (status !== "active" && status !== "complete") {
        res.status(400).json({ 
          message: "Status must be either 'active' or 'complete'" 
        });
        return;
      }

      const order = await orderModel.updateStatus(orderId, status);
      
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }
      
      res.json(order);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ message: error.message });
        return;
      }
      console.error("Error updating order status:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
}
