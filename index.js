import express from "express";
import dotenv from "dotenv";
import authRoute from "./routes/authRoutes.js";
import userRoute from "./routes/userRoutes.js";
import postRoute from "./routes/postRoutes.js";
import cookieParser from "cookie-parser";
import cloudinary from "./lib/utils/cloudinary.js";

dotenv.config();
const PORT = 8000;

const app = express();
app.use(express.json());
app.use(cookieParser());

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/users", userRoute);
app.use("/api/v1/posts", postRoute);
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
