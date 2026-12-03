// src/rest-resources/routes/api/v1/index.js
import { Router } from "express";
import authRoutes from "./auth.routes.js";
import catalogRoutes from "./catalog.routes.js";
import designsRoutes from "./designs.routes.js";
import publicContentRoutes from "./publicContent.routes.js";

const router = Router();

// Register all v1 routes here.
router.use("/auth", authRoutes);
router.use("/designs", designsRoutes);
router.use("/", publicContentRoutes);
router.use("/", catalogRoutes);

export default router;
