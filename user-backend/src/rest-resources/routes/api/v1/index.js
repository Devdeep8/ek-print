// src/rest-resources/routes/api/v1/index.js
import { Router } from "express";
import authRoutes from "./auth.routes.js";

const router = Router();

// Register all v1 routes here.
router.use("/auth", authRoutes);

export default router;
