import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { commentPost, createPost, deletePost, getPost, getPosts, likeUnlikePost, updatePost, userFollowingPosts, userLikedPosts, userPosts } from "../controllers/postController.js";

const router = express.Router();
router.get("/following-posts", protectRoute, userFollowingPosts)

router.get("/", protectRoute, getPosts)
router.post("/", protectRoute, createPost)
router.get("/:id", protectRoute, getPost)
router.put("/:id", protectRoute, updatePost)
router.delete("/:id", protectRoute, deletePost)


router.post("/like/:id", protectRoute, likeUnlikePost)
router.post("/comment/:id", protectRoute, commentPost)


router.get("/posts/:username", protectRoute, userPosts)
router.get("/liked/:id", protectRoute, userLikedPosts)

export default router;