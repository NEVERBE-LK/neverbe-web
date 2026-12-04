export interface GuestCheckoutProfile {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  zip?: string;
}

const GUEST_ID_KEY = "neverbe_guest_id";
const CHECKOUT_PROFILE_KEY = "neverbe_checkout_profile";
const RECENT_ORDERS_KEY = "neverbe_recent_orders";
const MAX_RECENT_ORDERS = 10;

export function getGuestId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(GUEST_ID_KEY);
    if (existing && existing.trim()) return existing.trim();

    const randomPart =
      typeof window.crypto?.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    const guestId = `guest_${randomPart.toLowerCase()}`;
    window.localStorage.setItem(GUEST_ID_KEY, guestId);
    return guestId;
  } catch {
    return "";
  }
}

export function getSavedCheckoutProfile(): GuestCheckoutProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CHECKOUT_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as GuestCheckoutProfile;
  } catch {
    return null;
  }
}

export function saveCheckoutProfile(profile: GuestCheckoutProfile): void {
  if (typeof window === "undefined") return;
  try {
    const normalized: GuestCheckoutProfile = {
      first_name: profile.first_name?.trim() || "",
      last_name: profile.last_name?.trim() || "",
      email: profile.email?.trim() || "",
      phone: profile.phone?.trim() || "",
      address: profile.address?.trim() || "",
      city: profile.city?.trim() || "",
      zip: profile.zip?.trim() || "",
    };
    window.localStorage.setItem(CHECKOUT_PROFILE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function clearCheckoutProfile(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CHECKOUT_PROFILE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function getRecentOrderIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is string => typeof id === "string" && id.trim().length > 0,
    );
  } catch {
    return [];
  }
}

export function addRecentOrderId(orderId: string | null | undefined): void {
  if (typeof window === "undefined") return;
  const trimmed = (orderId || "").trim();
  if (!trimmed) return;
  try {
    const existing = getRecentOrderIds().filter((id) => id !== trimmed);
    const updated = [trimmed, ...existing].slice(0, MAX_RECENT_ORDERS);
    window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors.
  }
}
