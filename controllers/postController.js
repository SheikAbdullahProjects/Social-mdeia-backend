import pool from "../db.js";
import { v2 as cloudinary } from "cloudinary";

export const createPost = async (req, res) => {
  try {
    const { title } = req.body;
    let { img } = req.body;
    const { id } = req.user;
    const [userExisting] = await pool.query(
      "SELECT * FROM users WHERE id = ?",
      [id]
    );
    if (userExisting.length === 0) {
      return res.status(404).json({ detail: "User not found" });
    }
    if (!title && !img) {
      return res.status(400).json({ detail: "Enter text or image" });
    }
    if (img) {
      const imgRes = await cloudinary.uploader.upload(img, { folder: "posts" });
      img = imgRes.secure_url;
    }

    const [post] = await pool.query(
      "INSERT INTO posts(title, img, userId) VALUES(?, ?, ?)",
      [title, img, id]
    );

    const [newPost] = await pool.query("SELECT * FROM posts WHERE id = ?", [
      post.insertId,
    ]);

    res.status(201).json(newPost[0]);
  } catch (error) {
    res.status(500).json(error);
  }
};

export const getPosts = async (req, res) => {
  try {
    const [posts] = await pool.query(
      `
  SELECT 
    p.*,
    JSON_OBJECT(
      'id', u.id,
      'email', u.email,
      'username', u.username,
      'profilePic', u.profile_pic
    ) AS postAuthor,

    -- 🗨️ Comments
    COALESCE(
      JSON_ARRAYAGG(
        IF(
          c.id IS NOT NULL,
          JSON_OBJECT(
            'id', c.id,
            'text', c.text,
            'commentUser', JSON_OBJECT(
              'id', cu.id,
              'email', cu.email,
              'username', cu.username,
              'profilePic', cu.profile_pic
            )
          ),
          NULL
        )
      ),
      JSON_ARRAY()
    ) AS comments,

    -- ❤️ Like count
    (SELECT COUNT(*) FROM likes WHERE postId = p.id) AS likeCount,

    -- 🙌 Liked users
    COALESCE(
      (
        SELECT JSON_ARRAYAGG(
                 JSON_OBJECT(
                   'id', lu.id,
                   'email', lu.email,
                   'username', lu.username,
                   'profilePic', lu.profile_pic
                 )
               )
        FROM likes l
        JOIN users lu ON lu.id = l.userId
        WHERE l.postId = p.id
      ),
      JSON_ARRAY()
    ) AS likedUsers

  FROM posts p
  JOIN users u ON u.id = p.userId
  LEFT JOIN comments c ON c.postId = p.id
  LEFT JOIN users cu ON cu.id = c.userId
  GROUP BY p.id
  ORDER BY p.createdAt DESC;
  `
    );

    if (posts.length === 0) {
      return res.status(404).json({ detail: "Post not found" });
    }
    res.status(200).json(posts);
  } catch (error) {
    res.status(500).json({ detail: error });
  }
};

export const getPost = async (req, res) => {
  try {
    const { id } = req.params;
    const [post] = await pool.query(
      `
  SELECT 
    p.*,
    JSON_OBJECT(
      'id', u.id,
      'email', u.email,
      'username', u.username,
      'profilePic', u.profile_pic
    ) AS postAuthor,

    -- 🗨️ Comments
    COALESCE(
      JSON_ARRAYAGG(
        IF(
          c.id IS NOT NULL,
          JSON_OBJECT(
            'id', c.id,
            'text', c.text,
            'commentUser', JSON_OBJECT(
              'id', cu.id,
              'email', cu.email,
              'username', cu.username,
              'profilePic', cu.profile_pic
            )
          ),
          NULL
        )
      ),
      JSON_ARRAY()
    ) AS comments,

    -- ❤️ Like count
    (SELECT COUNT(*) FROM likes WHERE postId = p.id) AS likeCount,

    -- 🙌 Liked users
    COALESCE(
      (
        SELECT JSON_ARRAYAGG(
                 JSON_OBJECT(
                   'id', lu.id,
                   'email', lu.email,
                   'username', lu.username,
                   'profilePic', lu.profile_pic
                 )
               )
        FROM likes l
        JOIN users lu ON lu.id = l.userId
        WHERE l.postId = p.id
      ),
      JSON_ARRAY()
    ) AS likedUsers

  FROM posts p
  JOIN users u ON u.id = p.userId
  LEFT JOIN comments c ON c.postId = p.id
  LEFT JOIN users cu ON cu.id = c.userId
  WHERE p.id = ?
  GROUP BY p.id
  ORDER BY p.createdAt DESC;
  `,
      [id]
    );

    if (post.length === 0) {
      return res.status(404).json({ detail: "Post not found" });
    }
    res.json(post[0]);
  } catch (error) {
    res.status(500).json({ detail: error });
  }
};

export const updatePost = async (req, res) => {
  try {
  } catch (error) {
    res.status(500).json({ detail: error });
  }
};

export const deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(id);
    const [post] = await pool.query("SELECT * FROM posts WHERE id = ?", [id]);
    if (post.length === 0) {
      return res.status(404).json({ detail: "Post not found" });
    }
    if (post[0].userId.toString() !== req.user.id.toString()) {
      return res
        .status(403)
        .json({ detail: "you don't access to delete this post" });
    }
    await pool.query("DELETE FROM posts WHERE id = ?", [id]);
    return res.status(204).json({ detail: "Post deleted successfully" });
  } catch (error) {
    res.status(500).json(error);
  }
};

export const commentPost = async (req, res) => {
  try {
    const { text } = req.body;
    const { id: userId } = req.user;
    const { id } = req.params;
    if (!text) {
      res.status(400).json({ detail: "Enter valid comment" });
    }

    const [post] = await pool.query("SELECT * FROM posts WHERE id = ?", [id]);
    if (post.length === 0) {
      return res.status(404).json({ detail: "Post not found" });
    }
    const [userExisting] = await pool.query(
      "SELECT * FROM users WHERE id = ?",
      [userId]
    );
    if (userExisting.length === 0) {
      return res.status(404).json({ detail: "User not found" });
    }
    await pool.query(
      "INSERT INTO comments(text, postId, userId) VALUES(?, ?, ?)",
      [text, id, userId]
    );
    res.status(200).json({ detail: "Comment crdeated successfully" });
  } catch (error) {
    res.status(500).json(error);
  }
};
export const likeUnlikePost = async (req, res) => {
  try {
    const { id: userId } = req.user;
    const { id } = req.params;

    const [post] = await pool.query("SELECT * FROM posts WHERE id = ?", [id]);
    if (post.length === 0) {
      return res.status(404).json({ detail: "Post not found" });
    }
    const [userExisting] = await pool.query(
      "SELECT * FROM users WHERE id = ?",
      [userId]
    );
    if (userExisting.length === 0) {
      return res.status(404).json({ detail: "User not found" });
    }
    const [isLiked] = await pool.query(
      "SELECT * FROM likes WHERE postId = ? AND userId = ?",
      [id, userId]
    );
    if (isLiked.length > 0) {
      await pool.query("DELETE FROM likes WHERE postId = ? AND userId = ?", [
        id,
        userId,
      ]);
      res.status(200).json({ detail: "Unliked the post" });
    } else {
      await pool.query("INSERT INTO likes(postId, userId) VALUES(?, ?)", [
        id,
        userId,
      ]);
      await pool.query(
        "INSERT INTO notification (fromId, toId, type) VALUES (?, ?, ?)",
        [userId, post[0].userId, "like"]
      );
      res.status(200).json({ detail: "Liked the post" });
    }
  } catch (error) {
    res.status(500).json(error);
  }
};

export const userLikedPosts = async (req, res) => {
  try {
    const { id } = req.params;
    const [userExists] = await pool.query("SELECT * FROM users WHERE id = ?", [
      id,
    ]);
    if (userExists.length === 0) {
      return res.status(404).json({ detail: "User not found" });
    }
    const [posts] = await pool.query(
      `SELECT p.*,

      COALESCE( 
        JSON_ARRAYAGG(
          IF(c.id IS NOT NULL,

          JSON_OBJECT(
            'id', c.id,
            'text', c.text,
            'commentUser', JSON_OBJECT(
              'id', cu.id,
              'email', cu.email,
              'username', cu.username,
              'profilePic', cu.profile_pic
          )
    )
          , NULL)
        )
      , JSON_ARRAY()) AS comments,


      (
      SELECT COUNT(*) FROM likes l WHERE p.id = l.postId
      ) AS likesCount,
      
      COALESCE( 
        (
          SELECT JSON_ARRAYAGG(
            JSON_OBJECT(
              'id', lu.id,
              'email', lu.email,
              'username', lu.username,
              'profilePic', lu.profile_pic
            )
          ) FROM likes l
        JOIN users lu ON lu.id = l.userId
        WHERE l.postId = p.id
        )

      ,JSON_ARRAY()) AS likedUser

    
      

      FROM likes l 
      JOIN posts p ON p.id = l.postId
      LEFT JOIN comments c ON p.id = c.postId
      LEFT JOIN users cu ON c.userId = cu.id
      WHERE l.userId = ?
      GROUP BY p.id`,
      [id]
    );
    if (posts.length === 0) {
      return res.status(404).json({ detail: "No liked posts found" });
    }
    res.status(200).json(posts);
  } catch (error) {
    return res.status(500).json(error);
  }
};
export const userPosts = async (req, res) => {
  try {
    const { username } = req.params;
    const [userExists] = await pool.query(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );
    if (userExists.length === 0) {
      return res.status(404).json({ detail: "User not found" });
    }
    const [posts] = await pool.query(
      `
  SELECT 
    p.*,
    JSON_OBJECT(
      'id', u.id,
      'email', u.email,
      'username', u.username,
      'profilePic', u.profile_pic
    ) AS postAuthor,

    -- 🗨️ Comments
    COALESCE(
      JSON_ARRAYAGG(
        IF(
          c.id IS NOT NULL,
          JSON_OBJECT(
            'id', c.id,
            'text', c.text,
            'commentUser', JSON_OBJECT(
              'id', cu.id,
              'email', cu.email,
              'username', cu.username,
              'profilePic', cu.profile_pic
            )
          ),
          NULL
        )
      ),
      JSON_ARRAY()
    ) AS comments,

    -- ❤️ Like count
    (SELECT COUNT(*) FROM likes WHERE postId = p.id) AS likeCount,

    -- 🙌 Liked users
    COALESCE(
      (
        SELECT JSON_ARRAYAGG(
                 JSON_OBJECT(
                   'id', lu.id,
                   'email', lu.email,
                   'username', lu.username,
                   'profilePic', lu.profile_pic
                 )
               )
        FROM likes l
        JOIN users lu ON lu.id = l.userId
        WHERE l.postId = p.id
      ),
      JSON_ARRAY()
    ) AS likedUsers

  FROM posts p
  JOIN users u ON u.id = p.userId
  LEFT JOIN comments c ON c.postId = p.id
  LEFT JOIN users cu ON cu.id = c.userId
  WHERE u.username = ?
  GROUP BY p.id
  ORDER BY p.createdAt DESC;
  `,
      [username]
    );
    if (posts.length === 0) {
      return res.status(404).json({ detail: "No liked posts found" });
    }
    return res.status(200).json({ detail: posts });
  } catch (error) {
    return res.status(500).json(error);
  }
};

export const userFollowingPosts = async (req, res) => {
  try {
    const { id } = req.user;

    const [userExisting] = await pool.query(
      "SELECT * FROM users WHERE id = ?",
      [id]
    );
    if (userExisting.length === 0) {
      return res.status(404).json({ detail: "User not found" });
    }

    const [posts] = await pool.query(
      `SELECT p.*,
      JSON_OBJECT(
        'id', u.id,
        'email', u.email,
        'username', u.username,
        'profilePic', u.profile_pic
      ) AS postAuthor,


      COALESCE(
        JSON_ARRAYAGG(
          IF(
            c.id IS NOT NULL,
            JSON_OBJECT(
              'id', c.id,
              'text', c.text,
              'commentUser', JSON_OBJECT(
                'id', cu.id,
                'email', cu.email,
                'username', cu.username,
                'profilePic', cu.profile_pic
              )
            ),
            NULL
          )
        ),
        JSON_ARRAY()
      ) AS comments,


      (SELECT COUNT(*) FROM likes WHERE postId = p.id) AS likeCount,


      COALESCE(
        (
          SELECT JSON_ARRAYAGG(
            JSON_OBJECT(
              'id', lu.id,
              'email', lu.email,
              'username', lu.username,
              'profilePic', lu.profile_pic
            )
          )
          FROM likes l
          JOIN users lu ON lu.id = l.userId
          WHERE l.postId = p.id
        ),
        JSON_ARRAY()
        ) AS likedUsers

        
        FROM posts p
        JOIN users u ON u.id = p.userId
        LEFT JOIN comments c ON c.postId = p.id
        LEFT JOIN users cu ON cu.id = c.userId
        WHERE u.id IN (
          SELECT r.followedId
          FROM relationships r
          WHERE r.followerId = ?
        )
        GROUP BY p.id
        ORDER BY p.createdAt DESC`,
      [id]
    );
    if (posts.length === 0) {
      return res.status(404).json({ detail: "No posts found from following" });
    }
    res.status(200).json(posts);
  } catch (error) {
    console.error(error);
    return res.status(500).json(error);
  }
};
