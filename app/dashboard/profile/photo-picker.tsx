"use client";

import { useRef, useState, useTransition, type ChangeEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useT } from "../../i18n";
import { secondaryButtonClass } from "../styles";
import { AVATARS } from "@/lib/avatars";
import { removeAvatar, setAvatar, setPresetAvatar } from "./photo-actions";

const MAX_MB = 15;
const TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const SIZE = 512;

/** Crops the image to a centered square and turns it into a small 512×512 JPG, whatever format it came in. */
async function toSquareJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.fillStyle = "#ffffff"; // transparent PNGs get a white background instead of black
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))), "image/jpeg", 0.9),
  );
}

export type PhotoUser = { id: string; initial: string; photoUrl: string | null; hasCustomPhoto: boolean };

export function PhotoPicker({ user }: { user: PhotoUser }) {
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [showAvatars, setShowAvatars] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const t = useT();

  const failed = t("We couldn't save the photo. Try again.", "No pudimos guardar la foto. Probá de nuevo.");
  const photo = preview ?? user.photoUrl;

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!TYPES.includes(file.type)) {
      setError(t("Choose a JPG, PNG, GIF or WebP image.", "Elegí una imagen JPG, PNG, GIF o WebP."));
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(t(`The photo must be smaller than ${MAX_MB} MB.`, `La foto tiene que pesar menos de ${MAX_MB} MB.`));
      return;
    }

    setError(null);
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);

    startTransition(async () => {
      const path = `${user.id}/${Date.now()}.jpg`;
      let jpeg: Blob;
      try {
        jpeg = await toSquareJpeg(file);
      } catch {
        setError(t("We couldn't read that image. Try another one.", "No pudimos leer esa imagen. Probá con otra."));
        setPreview(null);
        URL.revokeObjectURL(localUrl);
        return;
      }
      const { error: uploadError } = await createClient()
        .storage.from("avatars")
        .upload(path, jpeg, { contentType: "image/jpeg", cacheControl: "3600" });
      if (uploadError) console.error("Avatar upload failed:", uploadError);
      const result = uploadError ? { error: uploadError.message } : await setAvatar(path);
      if (result.error) setError(`${failed} (${result.error})`);
      setPreview(null);
      URL.revokeObjectURL(localUrl);
    });
  }

  function pickAvatar(url: string) {
    setError(null);
    setPreview(url);
    startTransition(async () => {
      const result = await setPresetAvatar(url);
      if (result.error) setError(`${failed} (${result.error})`);
      else setShowAvatars(false);
      setPreview(null);
    });
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await removeAvatar();
      if (result.error) setError(`${failed} (${result.error})`);
    });
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- photo from Supabase Storage or Google
          <img
            src={photo}
            alt={t("Your profile photo", "Tu foto de perfil")}
            referrerPolicy="no-referrer"
            className={`size-14 rounded-full object-cover transition-opacity ${pending ? "opacity-60" : ""}`}
          />
        ) : (
          <span className="flex size-14 items-center justify-center rounded-full bg-[#0f1a2e] text-lg font-medium text-white">
            {user.initial}
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            className={`${secondaryButtonClass} disabled:opacity-60`}
          >
            {pending
              ? t("Saving…", "Guardando…")
              : photo
                ? t("Change photo", "Cambiar foto")
                : t("Upload photo", "Subir foto")}
          </button>
          <button
            type="button"
            disabled={pending}
            aria-expanded={showAvatars}
            onClick={() => setShowAvatars((open) => !open)}
            className={`${secondaryButtonClass} disabled:opacity-60 ${showAvatars ? "border-[#4c2882]/40 text-[#4c2882]" : ""}`}
          >
            {t("Choose avatar", "Elegir avatar")}
          </button>
          {user.hasCustomPhoto && !pending && (
            <button
              type="button"
              onClick={remove}
              className="h-8 px-2 text-xs font-medium text-[#8a91a3] transition-colors hover:text-[#0f1a2e]"
            >
              {t("Remove", "Quitar")}
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={TYPES.join(",")}
          onChange={choose}
          className="hidden"
        />
      </div>
      {showAvatars && (
        <div role="radiogroup" aria-label={t("Avatars", "Avatares")} className="mt-4 grid max-w-md grid-cols-5 gap-2.5 sm:gap-3">
          {AVATARS.map((url, i) => {
            const selected = photo === url;
            return (
              <button
                key={url}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`Avatar ${i + 1}`}
                disabled={pending}
                onClick={() => pickAvatar(url)}
                className={`aspect-square overflow-hidden rounded-full transition-transform hover:scale-105 disabled:cursor-wait ${
                  selected ? "ring-2 ring-[#4c2882] ring-offset-2" : "ring-1 ring-black/[0.06]"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- animated SVG, next/image would freeze it */}
                <img src={url} alt="" className="size-full" />
              </button>
            );
          })}
        </div>
      )}
      <p role={error ? "alert" : undefined} className={`mt-2.5 text-xs ${error ? "text-red-600" : "text-[#8a91a3]"}`}>
        {error ?? t(`JPG, PNG, GIF or WebP, up to ${MAX_MB} MB — or pick an animated avatar.`, `JPG, PNG, GIF o WebP, hasta ${MAX_MB} MB, o elegí un avatar animado.`)}
      </p>
    </div>
  );
}
