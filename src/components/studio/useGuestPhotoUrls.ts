"use client";

import { useEffect, useRef } from "react";
import { IMAGE_TYPES, type PhotoUploadRequest } from "@/lib/media/contract";

export function useGuestPhotoUrls(maxBytes: number) {
  const photos = useRef(new Map<string, { file: File; src: string }>());

  useEffect(() => {
    const urls = photos.current;
    return () => {
      for (const { src } of urls.values()) URL.revokeObjectURL(src);
      urls.clear();
    };
  }, []);

  return (name: string, file?: File) => {
    const urls = photos.current;
    const previous = urls.get(name);
    if (previous && previous.file === file) return previous.src;
    if (previous) {
      URL.revokeObjectURL(previous.src);
      urls.delete(name);
    }
    if (
      !file?.size ||
      file.size > maxBytes ||
      !IMAGE_TYPES.includes(file.type as PhotoUploadRequest["type"])
    )
      return;
    const src = URL.createObjectURL(file);
    urls.set(name, { file, src });
    return src;
  };
}
