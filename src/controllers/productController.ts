import { Request, Response } from "express";
import { Product } from "../models/Product";
import { parseId, ValidationError } from "../utils/validators";

/**
 * Product Controller
 * Handles all HTTP requests related to product operations
 */
type IdParams = { id: string };
type CategoryParams = { category: string };

export class ProductController {
  constructor(private productModel: Product) {}

  /**
   * Get all products
   * GET /api/products
   * No authentication required
   */
  async index(req: Request, res: Response): Promise<void> {
    try {
      const products = await this.productModel.index();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Get product by ID
   * GET /api/products/id/:id
   * No authentication required
   */
  async show(req: Request<IdParams>, res: Response): Promise<void> {
    try {
      const id = parseId(req.params?.id, "product");
      const product = await this.productModel.show(id);
      
      if (!product) {
        res.status(404).json({ message: "Product not found" });
        return;
      }
      
      res.json(product);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ message: error.message });
        return;
      }
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Get products by category
   * GET /api/products/category/:category
   * No authentication required
   */
  async showCategory(req: Request<CategoryParams>, res: Response): Promise<void> {
    try {
      const category = req.params?.category;
      
      if (!category || category.trim() === "") {
        res.status(400).json({ message: "Invalid category parameter" });
        return;
      }

      const products = await this.productModel.showProductByCategory(category);
      
      if (!products || products.length === 0) {
        res.status(404).json({ 
          message: `No products found in category: ${category}` 
        });
        return;
      }
      
      res.json(products);
    } catch (error) {
      console.error("Error fetching products by category:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  /**
   * Create a new product
   * POST /api/products
   * Requires authentication
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { name, price, category } = req.body;

      // Validate required fields
      if (!name || price === undefined) {
        res.status(400).json({ 
          message: "Missing required fields: name, price" 
        });
        return;
      }

      // Validate price is a positive number
      if (typeof price !== "number" || price <= 0) {
        res.status(400).json({ 
          message: "Price must be a positive number" 
        });
        return;
      }

      const newProduct = await this.productModel.create(req.body);

      res.status(201).json(newProduct);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
}
