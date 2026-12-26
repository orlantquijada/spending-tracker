import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Manila is a whole number of hours from UTC, so the first run after midnight
// there is at 00:05.
crons.hourly(
  "post automatic items",
  { minuteUTC: 5 },
  internal.recurring.postDue
);

export default crons;
