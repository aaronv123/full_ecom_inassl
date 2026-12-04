import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listCatalogProducts,
  listProducts,
  updateProduct,
} from "../controllers/productsController.js";
import { requireCustomer } from "../middleware/requireCustomer.js";
import { requireSeller } from "../middleware/requireSeller.js";

const router = Router();

router.get("/catalog", requireCustomer, listCatalogProducts);
router.route("/").get(requireSeller, listProducts).post(requireSeller, createProduct);
router
  .route("/:id")
  .get(requireSeller, getProduct)
  .put(requireSeller, updateProduct)
  .delete(requireSeller, deleteProduct);

export default router;
