import { Router } from "express";
import {
  createAppointment,
  getAppointmentAvailability,
  getServiceCatalog,
  listAppointments,
  listServiceProviders,
  updateAppointmentStatus,
} from "../controllers/appointmentsController.js";
import { requireCustomer } from "../middleware/requireCustomer.js";
import { requireSeller } from "../middleware/requireSeller.js";

const router = Router();

router.get("/catalog", getServiceCatalog);
router.get("/providers", requireCustomer, listServiceProviders);
router.get("/availability", requireCustomer, getAppointmentAvailability);
router.get("/", listAppointments);
router.post("/", requireCustomer, createAppointment);
router.patch("/:id/status", requireSeller, updateAppointmentStatus);

export default router;
