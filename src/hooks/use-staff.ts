import { useEffect, useState } from "react";
import { z } from "zod";

import {
  apiRequest,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  subscribeAuthChange,
} from "@/lib/api";

export interface StaffUser {
  id: string;
  email: string;
  role: "staff";
}

export interface StaffSession {
  user: StaffUser;
}

export interface StaffState {
  loading: boolean;
  session: StaffSession | null;
  isStaff: boolean;
}

const staffUserSchema: z.ZodType<StaffUser> = z.object({
  id: z.string(),
  email: z.string(),
  role: z.literal("staff"),
});

const authMeSchema = z.object({
  user: staffUserSchema,
});

const authTokenSchema = z.object({
  token: z.string(),
  user: staffUserSchema,
});

const registerResponseSchema = z.object({
  message: z.string(),
  user: staffUserSchema,
});

const forgotResponseSchema = z.object({
  message: z.string(),
  devResetToken: z.string().optional(),
  devResetPath: z.string().optional(),
});

export interface ForgotPasswordResult {
  message: string;
  devResetToken?: string | undefined;
  devResetPath?: string | undefined;
}

export async function loginStaff(email: string, password: string): Promise<StaffUser> {
  const data = await apiRequest("/api/auth/login", authTokenSchema, {
    method: "POST",
    body: { email, password },
  });
  setStoredToken(data.token);
  return data.user;
}

export async function registerStaff(email: string, password: string): Promise<string> {
  const data = await apiRequest("/api/auth/register", registerResponseSchema, {
    method: "POST",
    body: { email, password },
  });
  return data.message;
}

export function requestPasswordReset(email: string): Promise<ForgotPasswordResult> {
  return apiRequest("/api/auth/forgot-password", forgotResponseSchema, {
    method: "POST",
    body: { email },
  });
}

export async function resetStaffPassword(token: string, password: string): Promise<StaffUser> {
  const data = await apiRequest("/api/auth/reset-password", authTokenSchema, {
    method: "POST",
    body: { token, password },
  });
  setStoredToken(data.token);
  return data.user;
}

export function logoutStaff(): void {
  clearStoredToken();
}

// The signed-in session and whether it has kitchen staff access.
export function useStaff(): StaffState {
  const [state, setState] = useState<StaffState>({ loading: true, session: null, isStaff: false });

  useEffect(() => {
    let active = true;
    const syncSession = async (): Promise<void> => {
      const token = getStoredToken();
      if (token === null || token === "") {
        if (active) {
          setState({ loading: false, session: null, isStaff: false });
        }
        return;
      }
      try {
        const data = await apiRequest("/api/auth/me", authMeSchema, { auth: true });
        if (active) {
          setState({
            loading: false,
            session: { user: data.user },
            isStaff: data.user.role === "staff",
          });
        }
      } catch {
        clearStoredToken();
        if (active) {
          setState({ loading: false, session: null, isStaff: false });
        }
      }
    };

    void syncSession();
    const unsubscribe = subscribeAuthChange(() => {
      void syncSession();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return state;
}
