import { API_BASE_URL } from "@/config/constants";

/**
 * Profile photo URL (GET /api/auth/users/{id}/photo: PhotoController sits under /api/auth; needs a session, the
 * BFF adds the token), or undefined.
 * `?v=` = file id: a new upload gets a new id, so the browser never shows the cached old photo.
 */
export function userPhotoUrl(user: { id: string; photoFileId: string | null }): string | undefined {
  return user.photoFileId ? `${API_BASE_URL}/auth/users/${user.id}/photo?v=${user.photoFileId}` : undefined;
}
