/** What the photo inputs accept, and the file ending each type is stored with. */
export const PHOTO_EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const PHOTO_TYPES = Object.keys(PHOTO_EXTENSIONS).join(",");
