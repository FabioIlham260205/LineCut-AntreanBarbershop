import { requireSuperAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { settingsUpdateSchema } from "@/lib/validation";
import {
  getSettingsForAdmin,
  updateSettings,
} from "@/services/super-admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireSuperAdmin(request);
    return ok(await getSettingsForAdmin());
  });
}

export async function PUT(request: Request) {
  return handle(async () => {
    const session = await requireSuperAdmin(request);
    const input = settingsUpdateSchema.parse(await request.json());
    return ok(await updateSettings(input.settings, session));
  });
}
