/** The 20 animated avatars a user can pick instead of uploading a photo (files in public/avatars). */
export const AVATAR_COUNT = 20;

export const AVATARS = Array.from({ length: AVATAR_COUNT }, (_, i) => `/avatars/avatar-${String(i + 1).padStart(2, "0")}.svg`);

export function isAvatar(url: string): boolean {
  return AVATARS.includes(url);
}
