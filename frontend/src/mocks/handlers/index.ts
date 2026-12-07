import { adminHandlers } from "./admin";
import { authHandlers } from "./auth";
import { bookingHandlers } from "./booking";
import { publicHandlers } from "./public";
import { queueHandlers } from "./queue";
import { superAdminHandlers } from "./super-admin";

export const handlers = [
  ...bookingHandlers,
  ...queueHandlers,
  ...publicHandlers,
  ...authHandlers,
  ...adminHandlers,
  ...superAdminHandlers,
];
