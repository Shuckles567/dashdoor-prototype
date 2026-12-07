import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { createCheckoutSession, checkoutSuccess } from "../controllers/payment.controller.js";

const router = express.Router();

// Account routes still require the existing login cookie.
router.post("/create-checkout-session", protectRoute, createCheckoutSession);
router.post("/checkout-success", protectRoute, checkoutSuccess);

// Only a browser holding the guest receipt cookie can read its confirmation.
router.post("/guest/create-checkout-session", createCheckoutSession);
router.post("/guest/checkout-success", checkoutSuccess);

export default router;
