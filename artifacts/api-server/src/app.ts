import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

// Fix for pino-http default import issue
const pino = pinoHttp.default ?? pinoHttp;

const app: Express = express();

// Logger middleware
app.use(
  pino({
    logger,
    serializers: {
      req(req: Request) {
        return {
          id: (req as any).id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res: Response) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  })
);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api", router);

// Health check (IMPORTANT for deployment)
app.get("/", (_req: Request, res: Response) => {
  res.send("ThreadMaster API is running 🚀");
});

export default app;