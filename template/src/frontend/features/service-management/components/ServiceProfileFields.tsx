"use client";

import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Service } from "../types/service";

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

export function ServiceProfileFields({
  service,
  idPrefix,
  onImageError,
}: {
  service?: Service;
  idPrefix: string;
  onImageError: (message: string) => void;
}) {
  const { t } = useLocale();
  return (
    <>
      <label>
        {t("price")}
        <input
          name="price"
          data-testid={idPrefix + "-price"}
          type="number"
          min={0}
          step="0.01"
          defaultValue={service?.price ?? 0}
        />
      </label>
      <label>
        {t("serviceImageUrl")}
        <input
          name="image"
          data-testid={idPrefix + "-image"}
          defaultValue={service?.image ?? ""}
        />
      </label>
      <label>
        {t("serviceImageFile")}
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
              .catch(() => onImageError(t("serviceImageTooLarge")));
          }}
        />
      </label>
      <label>
        {t("description")}
        <textarea
          name="description"
          data-testid={idPrefix + "-description"}
          defaultValue={service?.description ?? ""}
          dir="auto"
          rows={3}
        />
      </label>
    </>
  );
}
