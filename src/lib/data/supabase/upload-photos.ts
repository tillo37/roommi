"use client";

import { PHOTO_EXTENSIONS } from "@/lib/photo-types";
import { browserClient } from "./browser";

const MAX_BYTES = 5 * 1024 * 1024;

/** Uploads to the signed-in user's own folder. Leaves nothing behind when one of the files fails. */
export async function uploadPhotos(files: File[]): Promise<string[]> {
  const db = browserClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user || files.some((f) => !(f.type in PHOTO_EXTENSIONS) || f.size > MAX_BYTES)) throw Error("Photos can't be uploaded");
  const paths: string[] = [];
  try {
    for (const file of files) {
      const path = `${user.id}/${crypto.randomUUID()}.${PHOTO_EXTENSIONS[file.type]}`;
      const { error } = await db.storage.from("listing-media").upload(path, file);
      if (error) throw error;
      paths.push(path);
    }
  } catch (e) {
    await removePhotos(paths);
    throw e;
  }
  return paths;
}

export async function removePhotos(paths: string[]) {
  if (paths.length) await browserClient().storage.from("listing-media").remove(paths);
}
