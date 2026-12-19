import express from "express";
import protect from "../middleware/auth.middleware.js";
import { listCalendar, updateCalendarPreferences } from "../controllers/calendar.controller.js";
import { listTime, startTime, stopTime } from "../controllers/timeEntry.controller.js";

const router = express.Router();
router.use(protect, (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
});
router.get("/", listCalendar);
router.put("/preferences", updateCalendarPreferences);
router.get("/time", listTime);
router.post("/time", startTime);
router.patch("/time/:id/stop", stopTime);
export default router;
