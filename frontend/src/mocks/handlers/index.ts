import { bookingHandlers } from "./booking";
import { queueHandlers } from "./queue";

export const handlers = [...bookingHandlers, ...queueHandlers];
