import { Download, Share, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { clinicIdentity } from "@/content/clinic";
import {
  isIosSafari,
  isStandaloneDisplayMode,
  markInstallPromptDismissed,
  supportsNativeInstallPrompt,
  wasInstallPromptDismissedRecently,
} from "@/lib/pwa";

type PromptMode = "native" | "ios";

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [mode, setMode] = useState<PromptMode | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandaloneDisplayMode() || wasInstallPromptDismissedRecently()) {
      return;
    }

    const showIosPrompt = () => {
      if (!isIosSafari()) {
        return;
      }

      setMode("ios");
      setVisible(true);
    };

    const handleBeforeInstallPrompt = (event: BeforeInstallPromptEvent) => {
      event.preventDefault();
      setDeferredPrompt(event);
      setMode("native");
      setVisible(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setMode(null);
      setVisible(false);
    };

    if (supportsNativeInstallPrompt()) {
      window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    } else {
      showIosPrompt();
    }

    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const dismiss = () => {
    markInstallPromptDismissed();
    setVisible(false);
    setMode(null);
  };

  const install = async () => {
    if (!deferredPrompt) {
      return;
    }

    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;

    if (choice.outcome === "accepted") {
      setVisible(false);
      setMode(null);
    } else {
      dismiss();
    }

    setDeferredPrompt(null);
  };

  if (!visible || !mode) {
    return null;
  }

  return (
    <div className="pwa-install-banner fixed inset-x-4 z-[100] mx-auto max-w-md animate-in slide-in-from-bottom-4 fade-in duration-300 md:inset-x-auto md:right-6">
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-4 shadow-[var(--shadow-elevated)] backdrop-blur-md">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {mode === "ios" ? (
              <Share className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Download className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">Instalar {clinicIdentity.shortName}</p>
            {mode === "ios" ? (
              <p className="mt-1 text-sm text-muted-foreground">
                Toque em <span className="font-medium text-foreground">Partilhar</span> na barra do Safari e escolha{" "}
                <span className="font-medium text-foreground">Adicionar ao Ecrã Inicial</span> para abrir como app.
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                Adicione o portal ao ecrã inicial para abrir numa janela dedicada, como uma app.
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {mode === "native" ? (
                <Button size="sm" onClick={install}>
                  Instalar app
                </Button>
              ) : null}
              <Button size="sm" variant={mode === "ios" ? "default" : "ghost"} onClick={dismiss}>
                {mode === "ios" ? "Entendi" : "Agora não"}
              </Button>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Fechar aviso de instalação"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
