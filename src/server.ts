import "reflect-metadata";
import express from "express";
import { AppDataSource } from "./config/dataSource.js";
import apiRouter from "./routes/index.js";
import createProductsList from "./utills/createProducts.js";
import createUserAdmin from "./utills/createUserAdmin.js";
import { env } from "./config/dotenv.js";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import cors from "cors";
import helmet from "helmet";
import { globalLimiter } from "./middlewares/rateLimit.middleware.js";
import { errorHandler } from "./middlewares/errorHandler.middleware.js";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmet());

const allowedOrigins = env.CORS_ORIGIN.split(",").map((origin) =>
  origin.trim(),
);

app.use(
  cors({
    origin: (origin, callback) => {
      // no origin = same-origin / server-to-server requests (curl, health checks)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);
app.use(globalLimiter);
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
// raised from the 100kb default to fit a base64-encoded avatar thumbnail
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.get("/", (req, res) => {
  res.json({ message: "Server on" });
});
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api", apiRouter);
app.use(errorHandler);

try {
  await AppDataSource.initialize();
  console.log("Data Source has been initialized!");

  await createUserAdmin();
  await createProductsList();

  app.listen(env.PORT, () => {
    console.log(`Server running at port: ${env.PORT}`);
  });
} catch (error) {
  console.error("Error during Data Source initialization", error);
  process.exit(1);
}
