import { adminHandlers } from "./admin";
import { adminQueueHandlers } from "./admin-queue";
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
  ...superAdminHandlers,
];
