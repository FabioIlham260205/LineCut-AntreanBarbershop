import { adminHandlers } from "./admin";
import { adminDashboardHandlers } from "./admin-dashboard";
import { adminQueueHandlers } from "./admin-queue";
import { adminReportHandlers } from "./admin-reports";
import { authHandlers } from "./auth";
import { bookingHandlers } from "./booking";
import { customerHandlers } from "./customer";
import { publicHandlers } from "./public";
import { queueHandlers } from "./queue";
import { superAdminHandlers } from "./super-admin";

export const handlers = [
  ...bookingHandlers,
  ...queueHandlers,
  ...publicHandlers,
  ...authHandlers,
  ...customerHandlers,
  ...adminHandlers,
  ...adminQueueHandlers,
  ...adminDashboardHandlers,
  ...adminReportHandlers,
  ...superAdminHandlers,
];
