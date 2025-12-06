import { Pool } from "pg";

/**
 * Product interface representing product data structure
 */
export interface IProduct {
  id?: number;
  name: string;
  price: number;
  category: string;
}

/**
 * Product Model Class
 * Handles all database operations related to products
 * Includes CRUD operations and category-based queries
 */
export class Product {
  constructor(private pool: Pool) {}

  /**
   * Get all products from database
   * @returns Array of all products
   */
  async index(): Promise<IProduct[]> {
    try {
      const sql = "SELECT * FROM products ORDER BY id ASC";
      const result = await this.pool.query(sql);
      return result.rows;
    } catch (error) {
      throw new Error(`Failed to fetch products: ${error}`);
    }
  }

  /**
   * Get a single product by ID
   * @param id - Product ID
   * @returns Product object or null if not found
   */
  async show(id: number): Promise<IProduct | null> {
    try {
      const sql = "SELECT * FROM products WHERE id = $1";
      const result = await this.pool.query(sql, [id]);
      return result.rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch product by ID ${id}: ${error}`);
    }
  }

  /**
   * Create a new product
   * @param product - Product data
   * @returns Created product object
   */
  async create(product: IProduct): Promise<IProduct> {
    try {
      const sql = `
        INSERT INTO products (name, price, category)
        VALUES ($1, $2, $3)
        RETURNING id, name, price, category
      `;
      const result = await this.pool.query(sql, [
        product.name,
        product.price,
        product.category,
      ]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Failed to create product: ${error}`);
    }
  }

  /**
   * Update existing product
   * @param id - Product ID
   * @param product - Updated product data
   * @returns Updated product object or null if not found
   */
  async update(id: number, product: Partial<IProduct>): Promise<IProduct | null> {
    try {
      const fields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (product.name !== undefined) {
        fields.push(`name = $${paramCount++}`);
        values.push(product.name);
      }
      if (product.price !== undefined) {
        fields.push(`price = $${paramCount++}`);
        values.push(product.price);
      }
      if (product.category !== undefined) {
        fields.push(`category = $${paramCount++}`);
        values.push(product.category);
      }

      if (fields.length === 0) {
        throw new Error("No fields to update");
      }

      values.push(id);
      const sql = `
        UPDATE products
        SET ${fields.join(", ")}
        WHERE id = $${paramCount}
        RETURNING id, name, price, category
      `;

      const result = await this.pool.query(sql, values);
      return result.rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to update product ${id}: ${error}`);
    }
  }

  /**
   * Delete product by ID
   * @param id - Product ID
   * @returns Boolean indicating success
   */
  async delete(id: number): Promise<boolean> {
    try {
      const sql = "DELETE FROM products WHERE id = $1";
      const result = await this.pool.query(sql, [id]);
      return result.rowCount! > 0;
    } catch (error) {
      throw new Error(`Failed to delete product ${id}: ${error}`);
    }
  }

  /**
   * Get products by category
   * @param category - Product category
   * @returns Array of products in the specified category
   */
  async showProductByCategory(category: string): Promise<IProduct[]> {
    try {
      const sql = "SELECT * FROM products WHERE category = $1 ORDER BY id ASC";
      const result = await this.pool.query(sql, [category]);
      return result.rows;
    } catch (error) {
      throw new Error(`Failed to fetch products by category ${category}: ${error}`);
    }
  }

  /**
   * Get all unique categories
   * @returns Array of unique categories
   */
  async getCategories(): Promise<string[]> {
    try {
      const sql = `
        SELECT DISTINCT category
        FROM products
        WHERE category IS NOT NULL
        ORDER BY category ASC
      `;
      const result = await this.pool.query(sql);
      return result.rows.map((row) => row.category);
    } catch (error) {
      throw new Error(`Failed to fetch categories: ${error}`);
    }
  }

  /**
   * Search products by name
   * @param searchTerm - Search term for product name
   * @returns Array of matching products
   */
  async searchByName(searchTerm: string): Promise<IProduct[]> {
    try {
      const sql = `
        SELECT * FROM products
        WHERE name ILIKE $1
        ORDER BY id ASC
      `;
      const result = await this.pool.query(sql, [`%${searchTerm}%`]);
      return result.rows;
    } catch (error) {
      throw new Error(`Failed to search products: ${error}`);
    }
  }
}
