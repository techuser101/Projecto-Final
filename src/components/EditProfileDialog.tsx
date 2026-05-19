"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCamera,
  faCheck,
  faImage,
  faPen,
  faSpinner,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/* ------------------------------------------------------------------ */
/*  Helpers                                                             */
/* ------------------------------------------------------------------ */

async function uploadImage(
  bucket: string,
  path: string,
  file: File,
): Promise<string | null> {
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: true });
  if (error) return null;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return `${data.publicUrl}?t=${Date.now()}`;
}

/* ------------------------------------------------------------------ */
/*  Component                                                           */
/* ------------------------------------------------------------------ */

interface EditProfileDialogProps {
  /** Optional custom trigger element; defaults to an edit button */
  trigger?: React.ReactNode;
  /** Called after a successful save so the parent can refresh */
  onSaved?: () => void;
}

const EditProfileDialog = ({ trigger, onSaved }: EditProfileDialogProps) => {
  const { user, profile } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  /* form state */
  const [name, setName] = useState(profile?.name || "");
  const [bio, setBio] = useState(profile?.bio || "");

  /* image previews */
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    profile?.avatar_url || null,
  );
  const [coverPreview, setCoverPreview] = useState<string | null>(
    profile?.cover_url || null,
  );

  /* pending file objects (not yet uploaded) */
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const avatarRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  /* ---------------------------------------------------------------- */
  /*  File pickers                                                      */
  /* ---------------------------------------------------------------- */

  const pickAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Imagem deve ter menos de 5 MB");
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const pickCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Capa deve ter menos de 10 MB");
      return;
    }
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  /* ---------------------------------------------------------------- */
  /*  Save                                                              */
  /* ---------------------------------------------------------------- */

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);

    try {
      const updates: Record<string, string> = {};

      if (name.trim()) updates.name = name.trim();
      if (bio.trim() !== (profile?.bio || "")) updates.bio = bio.trim();

      if (avatarFile) {
        const ext = avatarFile.name.split(".").pop() || "jpg";
        const url = await uploadImage(
          "avatars",
          `${user.id}/avatar.${ext}`,
          avatarFile,
        );
        if (url) updates.avatar_url = url;
        else toast.error("Erro ao enviar avatar");
      }

      if (coverFile) {
        const ext = coverFile.name.split(".").pop() || "jpg";
        const url = await uploadImage(
          "avatars",
          `${user.id}/cover.${ext}`,
          coverFile,
        );
        if (url) updates.cover_url = url;
        else toast.error("Erro ao enviar capa");
      }

      if (Object.keys(updates).length > 0) {
        const { error } = await supabase
          .from("profiles")
          .update(updates)
          .eq("id", user.id);

        if (error) throw error;
      }

      toast.success("Perfil guardado!");
      setAvatarFile(null);
      setCoverFile(null);
      onSaved?.();
      setOpen(false);
    } catch {
      toast.error("Erro ao guardar perfil");
    } finally {
      setSaving(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Reset on open                                                     */
  /* ---------------------------------------------------------------- */

  const handleOpenChange = (val: boolean) => {
    if (val) {
      setName(profile?.name || "");
      setBio(profile?.bio || "");
      setAvatarPreview(profile?.avatar_url || null);
      setCoverPreview(profile?.cover_url || null);
      setAvatarFile(null);
      setCoverFile(null);
    }
    setOpen(val);
  };

  /* ---------------------------------------------------------------- */
  /*  Render                                                            */
  /* ---------------------------------------------------------------- */

  const initials =
    (profile?.name || user?.email || "?")
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm" className="gap-2">
            <FontAwesomeIcon icon={faPen} className="h-3.5 w-3.5" />
            Editar perfil
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] overflow-y-auto p-0 sm:max-w-md">
        <DialogHeader className="sr-only">
          <DialogTitle>Editar perfil</DialogTitle>
        </DialogHeader>

        {/* ---- Cover photo ---- */}
        <div className="relative h-32 w-full overflow-hidden bg-gradient-to-br from-slate-200 to-slate-300">
          <AnimatePresence mode="wait">
            {coverPreview ? (
              <motion.img
                key={coverPreview}
                src={coverPreview}
                alt="Capa"
                className="h-full w-full object-cover"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              />
            ) : (
              <motion.div
                key="placeholder"
                className="flex h-full w-full items-center justify-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <FontAwesomeIcon
                  icon={faImage}
                  className="h-8 w-8 text-slate-400"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Cover actions */}
          <div className="absolute right-3 top-3 flex gap-2">
            <button
              type="button"
              onClick={() => coverRef.current?.click()}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
              title="Alterar capa"
            >
              <FontAwesomeIcon icon={faImage} className="h-3.5 w-3.5" />
            </button>
            {coverPreview && (
              <button
                type="button"
                onClick={() => {
                  setCoverPreview(null);
                  setCoverFile(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
                title="Remover capa"
              >
                <FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Avatar overlapping cover */}
          <div className="absolute -bottom-8 left-5">
            <div className="relative">
              <div className="h-16 w-16 overflow-hidden rounded-full border-[3px] border-white bg-slate-200 shadow-md">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Avatar"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[hsl(var(--primary-soft,_160_45%_90%))]">
                    <span className="text-sm font-bold text-[hsl(var(--primary-strong,_160_50%_25%))]">
                      {initials}
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => avatarRef.current?.click()}
                className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[hsl(var(--primary,_160_50%_40%))] text-white shadow transition-opacity hover:opacity-90"
                title="Alterar foto"
              >
                <FontAwesomeIcon icon={faCamera} className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* ---- Form ---- */}
        <div className="px-5 pb-5 pt-12">
          <div className="mb-5 text-base font-semibold text-[var(--color-text-1,_hsl(220_9%_15%))]">
            Editar perfil
          </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ep-name" className="text-xs font-medium text-[var(--color-text-2)]">
                  Nome completo
                </Label>
                <Input
                  id="ep-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="O seu nome"
                />
              </div>

            <div className="space-y-1.5">
              <Label htmlFor="ep-email" className="text-xs font-medium text-[var(--color-text-2)]">
                Email
              </Label>
              <Input
                id="ep-email"
                value={user?.email || ""}
                disabled
                className="h-9 cursor-not-allowed text-sm opacity-60"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ep-bio" className="text-xs font-medium text-[var(--color-text-2)]">
                Biografia
              </Label>
              <Textarea
                id="ep-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Conte um pouco sobre si…"
                rows={3}
                className="resize-none text-sm"
                maxLength={200}
              />
              <p className="text-right text-[0.7rem] text-[var(--color-text-2)]">
                {bio.length}/200
              </p>
            </div>
          </div>

          <div ref={scopeRef} className="mt-6 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={saving}
              data-hover-button
            >
              <span>Cancelar</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-danger)]/12 text-[var(--color-danger)]" data-button-island>
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              </span>
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving} className="min-w-[7rem]" data-hover-button>
              {saving ? (
                <>
                  <FontAwesomeIcon
                    icon={faSpinner}
                    className="mr-2 h-3.5 w-3.5 animate-spin"
                  />
                  A guardar…
                </>
              ) : (
                <>
                  <span>Guardar alterações</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                    <FontAwesomeIcon icon={faCheck} className="h-4 w-4" />
                  </span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={avatarRef}
          type="file"
          accept="image/*"
          onChange={pickAvatar}
          className="hidden"
        />
        <input
          ref={coverRef}
          type="file"
          accept="image/*"
          onChange={pickCover}
          className="hidden"
        />
      </DialogContent>
    </Dialog>
  );
};

export default EditProfileDialog;
