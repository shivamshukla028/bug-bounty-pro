import { Router, type IRouter } from "express";
import healthRouter from "./health";
import sessionsRouter from "./sessions";
import commandsRouter from "./commands";
import findingsRouter from "./findings";
import reportsRouter from "./reports";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(sessionsRouter);
router.use(commandsRouter);
router.use(findingsRouter);
router.use(reportsRouter);
router.use(statsRouter);

export default router;
