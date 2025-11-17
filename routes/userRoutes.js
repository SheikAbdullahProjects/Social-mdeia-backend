import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { followUnfollowUser, getProfile, getSuggestedUsers, updateUserProfile } from "../controllers/userController.js";


const router = express.Router();

router.get("/profile/:username", protectRoute, getProfile)
router.get("/suggested", protectRoute, getSuggestedUsers)
router.post("/follow/:id", protectRoute, followUnfollowUser)
router.put("/update", protectRoute, updateUserProfile)


export default router