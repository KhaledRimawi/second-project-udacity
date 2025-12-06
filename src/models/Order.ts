import { Pool, PoolClient } from "pg";

/**
 * Order interface representing order data structure
 */
export interface IOrder {
  id?: number;
  user_id: number;
  status: string;
}

/**
 * Order Product interface for order items
 */
export interface IOrderProduct {
  id?: number;
  order_id: number;
  product_id: number;
  quantity: number;
}

/**
 * Extended order interface with product details
 */
export interface IOrderWithProducts extends IOrder {
  products?: Array<{
    product_id: number;
    product_name: string;
    quantity: number;
    price: number;
  }>;
}

/**
 * Order Model Class
 * Handles all database operations related to orders
 * Includes transaction support for complex operations
 */
export class Order {
  constructor(private pool: Pool) {}

  /**
   * Get current (active) order for a user
   * @param userId - User ID
   * @returns Active order with products or null if not found
   */
  async getCurrentOrderByUser(userId: number): Promise<IOrderWithProducts | null> {
    try {
      const orderQuery = `
        SELECT id, user_id, status
        FROM orders
        WHERE user_id = $1 AND status = 'active'
        ORDER BY id DESC
        LIMIT 1
      `;
      
      const orderResult = await this.pool.query(orderQuery, [userId]);
      
      if (orderResult.rows.length === 0) {
        return null;
      }

      const order = orderResult.rows[0];
      
      // Get products for this order
      const productsQuery = `
        SELECT 
          oi.product_id,
          p.name as product_name,
          oi.quantity,
          p.price
        FROM orderitem oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = $1
        ORDER BY oi.id ASC
      `;
      
      const productsResult = await this.pool.query(productsQuery, [order.id]);
      
      return {
        ...order,
        products: productsResult.rows
      };
    } catch (error) {
      throw new Error(`Failed to fetch current order for user ${userId}: ${error}`);
    }
  }

  /**
   * Get completed orders for a user
   * @param userId - User ID
   * @returns Array of completed orders with products
   */
  async getCompletedOrdersByUser(userId: number): Promise<IOrderWithProducts[]> {
    try {
      const ordersQuery = `
        SELECT id, user_id, status
        FROM orders
        WHERE user_id = $1 AND status = 'complete'
        ORDER BY id DESC
      `;
      
      const ordersResult = await this.pool.query(ordersQuery, [userId]);
      
      const orders: IOrderWithProducts[] = [];
      
      for (const order of ordersResult.rows) {
        const productsQuery = `
          SELECT 
            oi.product_id,
            p.name as product_name,
            oi.quantity,
            p.price
          FROM orderitem oi
          JOIN products p ON oi.product_id = p.id
          WHERE oi.order_id = $1
          ORDER BY oi.id ASC
        `;
        
        const productsResult = await this.pool.query(productsQuery, [order.id]);
        
        orders.push({
          ...order,
          products: productsResult.rows
        });
      }
      
      return orders;
    } catch (error) {
      throw new Error(`Failed to fetch completed orders for user ${userId}: ${error}`);
    }
  }

  /**
   * Create a new order
   * @param userId - User ID
   * @returns Created order object
   */
  async create(userId: number): Promise<IOrder> {
    try {
      const sql = `
        INSERT INTO orders (user_id, status)
        VALUES ($1, 'active')
        RETURNING id, user_id, status
      `;
      
      const result = await this.pool.query(sql, [userId]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Failed to create order for user ${userId}: ${error}`);
    }
  }

  /**
   * Add a product to an order with transaction support
   * @param orderId - Order ID
   * @param productId - Product ID
   * @param quantity - Product quantity
   * @returns Added order product object
   */
  async addProduct(
    orderId: number,
    productId: number,
    quantity: number
  ): Promise<IOrderProduct> {
    const client: PoolClient = await this.pool.connect();
    
    try {
      await client.query('BEGIN');

      // Verify order exists and is active
      const orderCheck = await client.query(
        'SELECT id, status FROM orders WHERE id = $1',
        [orderId]
      );

      if (orderCheck.rows.length === 0) {
        throw new Error(`Order ${orderId} not found`);
      }

      if (orderCheck.rows[0].status !== 'active') {
        throw new Error(`Order ${orderId} is not active`);
      }

      // Verify product exists
      const productCheck = await client.query(
        'SELECT id FROM products WHERE id = $1',
        [productId]
      );

      if (productCheck.rows.length === 0) {
        throw new Error(`Product ${productId} not found`);
      }

      // Check if product already exists in order
      const existingItem = await client.query(
        'SELECT id, quantity FROM orderitem WHERE order_id = $1 AND product_id = $2',
        [orderId, productId]
      );

      let result;
      if (existingItem.rows.length > 0) {
        // Update quantity if product already exists
        const newQuantity = existingItem.rows[0].quantity + quantity;
        result = await client.query(
          `UPDATE orderitem 
           SET quantity = $1
           WHERE order_id = $2 AND product_id = $3
           RETURNING id, order_id, product_id, quantity`,
          [newQuantity, orderId, productId]
        );
      } else {
        // Insert new product
        result = await client.query(
          `INSERT INTO orderitem (order_id, product_id, quantity)
           VALUES ($1, $2, $3)
           RETURNING id, order_id, product_id, quantity`,
          [orderId, productId, quantity]
        );
      }

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw new Error(`Failed to add product to order: ${error}`);
    } finally {
      client.release();
    }
  }

  /**
   * Update order status
   * @param orderId - Order ID
   * @param status - New status ('active' or 'complete')
   * @returns Updated order object or null if not found
   */
  async updateStatus(orderId: number, status: string): Promise<IOrder | null> {
    try {
      // Validate status
      if (!['active', 'complete'].includes(status)) {
        throw new Error(`Invalid status: ${status}. Must be 'active' or 'complete'`);
      }

      const sql = `
        UPDATE orders
        SET status = $1
        WHERE id = $2
        RETURNING id, user_id, status
      `;
      
      const result = await this.pool.query(sql, [status, orderId]);
      return result.rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to update order status: ${error}`);
    }
  }

  /**
   * Get order by ID with product details
   * @param orderId - Order ID
   * @returns Order object with products or null if not found
   */
  async getById(orderId: number): Promise<IOrderWithProducts | null> {
    try {
      const orderQuery = `
        SELECT id, user_id, status
        FROM orders
        WHERE id = $1
      `;
      
      const orderResult = await this.pool.query(orderQuery, [orderId]);
      
      if (orderResult.rows.length === 0) {
        return null;
      }

      const order = orderResult.rows[0];
      
      const productsQuery = `
        SELECT 
          oi.product_id,
          p.name as product_name,
          oi.quantity,
          p.price
        FROM orderitem oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = $1
        ORDER BY oi.id ASC
      `;
      
      const productsResult = await this.pool.query(productsQuery, [order.id]);
      
      return {
        ...order,
        products: productsResult.rows
      };
    } catch (error) {
      throw new Error(`Failed to fetch order ${orderId}: ${error}`);
    }
  }

  /**
   * Delete an order and its order items (cascade)
   * @param orderId - Order ID
   * @returns Boolean indicating success
   */
  async delete(orderId: number): Promise<boolean> {
    try {
      const sql = "DELETE FROM orders WHERE id = $1";
      const result = await this.pool.query(sql, [orderId]);
      return result.rowCount! > 0;
    } catch (error) {
      throw new Error(`Failed to delete order ${orderId}: ${error}`);
    }
  }

  /**
   * Get all orders for a user
   * @param userId - User ID
   * @returns Array of all orders (active and complete) with products
   */
  async getAllOrdersByUser(userId: number): Promise<IOrderWithProducts[]> {
    try {
      const ordersQuery = `
        SELECT id, user_id, status
        FROM orders
        WHERE user_id = $1
        ORDER BY id DESC
      `;
      
      const ordersResult = await this.pool.query(ordersQuery, [userId]);
      
      const orders: IOrderWithProducts[] = [];
      
      for (const order of ordersResult.rows) {
        const productsQuery = `
          SELECT 
            oi.product_id,
            p.name as product_name,
            oi.quantity,
            p.price
          FROM orderitem oi
          JOIN products p ON oi.product_id = p.id
          WHERE oi.order_id = $1
          ORDER BY oi.id ASC
        `;
        
        const productsResult = await this.pool.query(productsQuery, [order.id]);
        
        orders.push({
          ...order,
          products: productsResult.rows
        });
      }
      
      return orders;
    } catch (error) {
      throw new Error(`Failed to fetch all orders for user ${userId}: ${error}`);
    }
  }
}
