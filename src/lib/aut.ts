import api, { authStorage } from "./api";

export type Role =
  | "MCHUNGAJI"
  | "MZEE_KIONGOZI"
  | "MHAZINI"
  | "MKUU_WA_UWAKILI";

export type BackendUser = {
  id: string;
  mtaa: string;
  church: string | null;
  church_name: string | null;
  username: string;
  name: string;
  role: Role;
  role_display: string;
  email: string;
  phone: string;
  address: string;
  baptized: boolean;
  baptism_date: string | null;
  profile_picture: string;
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  notes: string;
  created_at: string;
  updated_at: string;
};

export const authApi = {
  // ============================================================
  // LOGIN
  // ============================================================
  async login(username: string, password: string) {
    const { data } = await api.post("/auth/login/", { username, password });
    authStorage.set(data.access, data.refresh, data.user);
    return data.user as BackendUser;
  },

  // ============================================================
  // LOGOUT
  // ============================================================
  async logout() {
    try {
      await api.post("/auth/logout/");
    } catch {
      // ignore
    }
    authStorage.clear();
  },

  // ============================================================
  // ME
  // ============================================================
  async me() {
    const { data } = await api.get("/auth/me/");
    authStorage.setUser(data);
    return data as BackendUser;
  },

  // ============================================================
  // REGISTER — step 1: request OTP
  // ============================================================
async registerRequestOtp(payload: {
  name: string;
  username: string;
  phone: string;
  email?: string;
  address?: string;
  password: string;
  role: Role;
  church?: string;
  baptized?: boolean;
}) {
  const { data } = await api.post("/auth/register/request-otp/", payload);
  return data as {
    detail: string;
    phone: string;
    expires_in: number;
    sms_sent: boolean;
    otp?: string; // ← DEV only
  };
},

  // ============================================================
  // REGISTER — step 2: verify OTP
  // ============================================================
  async registerVerifyOtp(phone: string, code: string) {
    const { data } = await api.post("/auth/register/verify-otp/", {
      phone,
      code,
      purpose: "REGISTER",
    });
    authStorage.set(data.access, data.refresh, data.user);
    return data.user as BackendUser;
  },

  // ============================================================
  // RESET — step 1: request OTP
  // ============================================================
  async resetRequestOtp(phone: string) {
  const { data } = await api.post("/auth/reset/request-otp/", {
    phone,
    purpose: "RESET_PASSWORD",
  });
  return data as {
    detail: string;
    phone: string;
    expires_in: number;
    sms_sent: boolean;
    otp?: string; // ← DEV only
  };
},

  // ============================================================
  // RESET — step 2: verify OTP → reset_token
  // ============================================================
  async resetVerifyOtp(phone: string, code: string) {
    const { data } = await api.post("/auth/reset/verify-otp/", {
      phone,
      code,
    });
    return data as { detail: string; reset_token: string; expires_in: number };
  },

  // ============================================================
  // RESET — step 3: set new password
  // ============================================================
  async resetConfirm(reset_token: string, new_password: string) {
    const { data } = await api.post("/auth/reset/confirm/", {
      reset_token,
      new_password,
    });
    return data;
  },

  // ============================================================
  // PROFILE
  // ============================================================
  async updateProfile(payload: Partial<BackendUser>) {
    const { data } = await api.put("/auth/profile/", payload);
    authStorage.setUser(data);
    return data as BackendUser;
  },

  async changePassword(current_password: string, new_password: string) {
    const { data } = await api.post("/auth/change-password/", {
      current_password,
      new_password,
    });
    return data;
  },

  // ============================================================
  // LOCAL
  // ============================================================
  currentUser(): BackendUser | null {
    return authStorage.getUser();
  },

  isAuthenticated(): boolean {
    return !!authStorage.getAccess();
  },
};


/**
 * Mchungaji anaweza kuona makanisa yote ya mtaa wake.
 * Wengine wanaona kanisa lao moja pekee.
 */
export function isMchungaji(user: BackendUser | null): boolean {
  return user?.role === "MCHUNGAJI";
}

/**
 * Returns the church ID that should be auto-loaded for this user.
 * - Mchungaji: null (atachagua kanisa lolote la mtaa wake — lakini
 *   tutam-load la kwanza kiotomatiki)
 * - Wengine: user.church (kanisa lao pekee)
 */
export function getDefaultChurchId(user: BackendUser | null): string | null {
  if (!user) return null;
  if (user.role === "MCHUNGAJI") return null;
  return user.church ?? null;
}

/**
 * Church filter params for /churches/ API:
 * - Mchungaji: { mtaa: user.mtaa }
 * - Wengine: { id: user.church }
 */
export function getChurchFilterParams(
  user: BackendUser | null
): Record<string, string> {
  if (!user) return {};
  if (user.role === "MCHUNGAJI") {
    return user.mtaa ? { mtaa: user.mtaa } : {};
  }
  return user.church ? { id: user.church } : {};
}

/**
 * Convenience: current user from storage.
 */
export function getCurrentUser(): BackendUser | null {
  return authApi.currentUser();
}
