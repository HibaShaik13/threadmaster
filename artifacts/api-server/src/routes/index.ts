import { Router, type IRouter } from "express";
import healthRouter from "./health";
import threadmasterRouter from "./threadmaster";

const router: IRouter = Router();

router.use(healthRouter);
router.use(threadmasterRouter);

export default router;
