import pool from "../db.js";
import { v2 as cloudinary } from "cloudinary";

export const getProfile = async (req, res) => {
  try {
    const { username } = req.params;
    const [existingUser] = await pool.query(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );
    if (existingUser.length === 0)
      return res.status(404).json({ detail: "User not found" });
    const { password, ...others } = existingUser[0];
    res.status(200).json({ user: others });
  } catch (error) {
    console.log(error);
    res.status(500).json(error);
  }
};

export const followUnfollowUser = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user.id;

    if (id === currentUserId.toString())
      return res
        .status(400)
        .json({ detail: "You can't follow/unfollow your account" });

    const [userExisting] = await pool.query(
      "SELECT * FROM users WHERE id = ?",
      [id]
    );
    if (userExisting.length === 0)
      return res.status(404).json({ detail: "User not found" });

    const [relationship] = await pool.query(
      "SELECT * FROM relationships WHERE followerId = ? AND followedId = ?",
      [currentUserId, id]
    );

    if (relationship.length === 0) {
      await pool.query(
        "INSERT INTO relationships(followerId, followedId) VALUES (?, ?)",
        [currentUserId, id]
      );
      await pool.query(
        "INSERT INTO notification (fromId, toId, type) VALUES (?, ?, ?)",
        [currentUserId, id, "follow"]
      );
      return res.status(200).json({ detail: "User followed successfully" });
    } else {
      await pool.query(
        "DELETE FROM relationships WHERE followerId = ? AND followedId = ?",
        [currentUserId, id]
      );
      return res.status(200).json({ detail: "User unfollowed successfully" });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json(error);
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    let { profile_pic, cover_pic, bio, link } = req.body;
    const {id} = req.user

    const [currentUser] = await pool.query("SELECT * FROM users WHERE id = ?", [id]);
    if (currentUser.length === 0) {
      return res.status(404).json({ detail: "User not found" });
    }

    let newProfilePic = currentUser[0].profile_pic;
    let newCoverPic = currentUser[0].cover_pic;
    bio = bio || currentUser[0].bio
    link = link || currentUser[0].link

    if (profile_pic) {
      if (currentUser[0].profile_pic) {
        const publicId = currentUser[0].profile_pic.split("/").slice(-2).join("/").split(".")[0];
        await cloudinary.uploader.destroy(publicId);
      }
      const uploadRes = await cloudinary.uploader.upload(profile_pic, { folder: "profile_pics" });
      newProfilePic = uploadRes.secure_url;
    }

    if (cover_pic) {
      if (currentUser[0].cover_pic) {
        const publicId = currentUser[0].cover_pic.split("/").slice(-2).join("/").split(".")[0];
        await cloudinary.uploader.destroy(publicId);
      }
      const uploadRes = await cloudinary.uploader.upload(cover_pic, { folder: "cover_pics" });
      newCoverPic = uploadRes.secure_url;
    }

    await pool.query(
      "UPDATE users SET profile_pic = ?, cover_pic = ?, bio = ?, link = ? WHERE id = ?",
      [newProfilePic, newCoverPic, bio, link, id]
    );

    const [updatedUser] = await pool.query("SELECT * FROM users WHERE id = ?", [id]);
    const { password, ...others } = updatedUser[0]; 

    res.status(200).json(others);
  } catch (error) {
    console.error(error);
    res.status(500).json({ detail: "Error updating user profile", error });
  }
};

export const getSuggestedUsers = async (req, res) => {
  try {
    const { id } = req.user;
    console.log(typeof id);
    const [users] = await pool.query(
      `SELECT u.*
       FROM users u
       WHERE u.id != ?
       AND u.id NOT IN (
         SELECT followedId FROM relationships WHERE followerId = ? 
       ) LIMIT 4`,
      [id, id]
    );
    console.log(users);
    const suggestedUsers = users.map(({ password, ...rest }) => rest);

    res.status(200).json(suggestedUsers);
  } catch (error) {
    res.status(500).json(error);
  }
};
