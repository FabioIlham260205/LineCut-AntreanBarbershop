import { useCallback, useEffect, useMemo } from "react";
import type { PropsWithChildren } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { MeResponse } from "@/types/auth";
import { detachPushSubscription } from "@/lib/push";
import { fetchMe, loginAdmin, loginCustomer as loginCustomerApi, logoutSession, registerCustomer as registerCustomerApi } from "./auth-api";
import { AuthContext } from "./auth-context";
import type { AuthContextValue } from "./auth-context";

const AUTH_QUERY_KEY = ["auth", "me"] as const;

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();

  const sessionQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: fetchMe,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
  }, [queryClient]);

  useEffect(() => {
    const clearSession = () => {
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
    };

    window.addEventListener("linecut:unauthorized", clearSession);
    return () => window.removeEventListener("linecut:unauthorized", clearSession);
  }, [queryClient]);

  const login = useCallback(
    async (email: string, password: string) => {
      await detachPushSubscription();
      const result = await loginAdmin(email, password);
      queryClient.setQueryData<MeResponse | null>(AUTH_QUERY_KEY, () => ({
        kind: "PROFILE",
        profile: result.profile,
      }));
      return result;
    },
    [queryClient],
  );

  const loginCustomer = useCallback(
    async (identifier: string, password: string) => {
      const result = await loginCustomerApi(identifier, password);
      queryClient.setQueryData<MeResponse | null>(AUTH_QUERY_KEY, () => ({
        kind: "CUSTOMER",
        customer: result.customer,
      }));
      return result;
    },
    [queryClient],
  );

  const registerCustomer = useCallback(
    async (input: Parameters<typeof registerCustomerApi>[0]) => {
      const result = await registerCustomerApi(input);
      queryClient.setQueryData<MeResponse | null>(AUTH_QUERY_KEY, () => ({
        kind: "CUSTOMER",
        customer: result.customer,
      }));
      return result;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      const me = queryClient.getQueryData<MeResponse | null>(AUTH_QUERY_KEY);
      if (me?.kind === "CUSTOMER") {
        await detachPushSubscription();
      }
      await logoutSession();
    } finally {
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      queryClient.removeQueries({ queryKey: ["admin"] });
      queryClient.removeQueries({ queryKey: ["super-admin"] });
      queryClient.removeQueries({ queryKey: ["notifications"] });
      queryClient.removeQueries({ queryKey: ["customer"] });
    }
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(() => {
    const me = sessionQuery.data ?? null;

    const user =
      me?.kind === "PROFILE"
        ? {
            sub: me.profile.id,
            kind: "PROFILE" as const,
            role: me.profile.role,
            name: me.profile.fullName,
            email: me.profile.email,
          }
        : me?.kind === "CUSTOMER"
          ? {
              sub: me.customer.id,
              kind: "CUSTOMER" as const,
              role: "CUSTOMER" as const,
              name: me.customer.name,
              email: me.customer.email ?? "",
            }
          : null;

    const status =
      sessionQuery.isPending && user === null
        ? "loading"
        : user
          ? "authenticated"
          : "anonymous";

    return {
      status,
      user,
      profile: me?.kind === "PROFILE" ? me.profile : null,
      customer: me?.kind === "CUSTOMER" ? me.customer : null,
      role: user?.role ?? null,
      isAuthenticated: user !== null,
      login,
      loginCustomer,
      registerCustomer,
      logout,
      refresh,
    };
  }, [sessionQuery.data, sessionQuery.isPending, login, loginCustomer, registerCustomer, logout, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
