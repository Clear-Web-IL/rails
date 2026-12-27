"use client";

import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Worker } from "../types/worker";

const maxImageBytes = 200_000;

async function readImage(file: File): Promise<string> {
  if (file.size > maxImageBytes) throw new Error("too-large");
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("read-failed"));
    reader.readAsDataURL(file);
  });
}

export function WorkerProfileFields({
  worker,
  idPrefix,
  onImageError,
}: {
  worker?: Worker;
  idPrefix: string;
  onImageError: (message: string) => void;
}) {
  const { t } = useLocale();
  return (
    <>
      <label>
        {t("phone")}
        <input
          name="phone"
          data-testid={idPrefix + "-phone"}
          className="ltr-isolate"
          defaultValue={worker?.phone ?? ""}
        />
      </label>
      <label>
        {t("profileImageUrl")}
        <input
          name="image"
          data-testid={idPrefix + "-image"}
          defaultValue={worker?.image ?? ""}
        />
      </label>
      <label>
        {t("profileImageFile")}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          data-testid={idPrefix + "-image-file"}
          onChange={(event) => {
            const file = event.target.files?.[0];
            const field = event.currentTarget.form?.elements.namedItem(
              "image",
            ) as HTMLInputElement | null;
            if (!file || !field) return;
            void readImage(file)
              .then((image) => {
                field.value = image;
              })
              .catch(() => onImageError(t("profileImageTooLarge")));
          }}
        />
      </label>
      <label>
        {t("bio")}
        <textarea
          name="bio"
          data-testid={idPrefix + "-bio"}
          defaultValue={worker?.bio ?? ""}
          dir="auto"
          rows={3}
        />
      </label>
    </>
  );
}
