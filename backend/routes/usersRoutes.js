import { Router } from "express";
import {
  getCurrentUser,
  deleteAccount,
  registerUser,
  requestPasswordReset,
  resetPassword,
  signIn,
  signOut,
  updateProfile,
} from "../controllers/usersController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.post("/", registerUser);
router.post("/login", signIn);
router.post("/forgot-password", requestPasswordReset);
router.post("/reset-password", resetPassword);
router.get("/me", requireAuth, getCurrentUser);
router.patch("/me", requireAuth, updateProfile);
router.delete("/me", requireAuth, deleteAccount);
router.post("/logout", requireAuth, signOut);

export default router;
