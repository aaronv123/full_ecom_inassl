import { Router } from "express";
import {
  confirmOrderDelivery,
  createOrder,
  deleteOrder,
  getOrder,
  listOrders,
  requestOrderCancellation,
  respondToCancellationRequest,
  updateOrder,
} from "../controllers/ordersController.js";
import { requireCustomer } from "../middleware/requireCustomer.js";
import { requireSeller } from "../middleware/requireSeller.js";

const router = Router();

router.route("/").get(listOrders).post(createOrder);
router.patch("/:id/confirm-delivery", requireCustomer, confirmOrderDelivery);
router.patch("/:id/request-cancellation", requireCustomer, requestOrderCancellation);
router.patch("/:id/cancellation-request", requireSeller, respondToCancellationRequest);
router.route("/:id").get(getOrder).put(requireSeller, updateOrder).delete(requireSeller, deleteOrder);

export default router;
