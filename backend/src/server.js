import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routers/auth.routes.js";
import config from "./config/config.js";
import connectDB from "./config/database.js";
import issueRoutes from "./routers/issue.routes.js";
import requestRoutes from "./routers/request.routes.js";
import notificationRoutes from "./routers/notification.routes.js";

connectDB();

const app = express();


app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/notifications", notificationRoutes);


app.listen(config.port, () => {
  console.log(`Server is running on port ${config.port}`);
});