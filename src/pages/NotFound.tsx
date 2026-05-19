import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faArrowRight, faCompass } from "@fortawesome/free-solid-svg-icons";

import { Button } from "@/components/ui/button";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);

  useEffect(() => {
    console.error("404 Error: route not found", location.pathname);
  }, [location.pathname]);

  return (
    <div ref={scopeRef} className="medical-backdrop flex min-h-[100dvh] items-center justify-center px-4 py-8">
      <div className="surface-shell w-full max-w-2xl" data-hover-card>
        <div className="surface-core px-8 py-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
            <FontAwesomeIcon icon={faCompass} className="h-7 w-7" />
          </div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-[hsl(var(--primary-strong))]">404</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.06em] text-foreground md:text-5xl">
            Esta página não está disponível
          </h1>
          <p className="mx-auto mt-4 max-w-[34rem] text-sm leading-7 text-muted-foreground md:text-base">
            O endereço <span className="font-semibold text-foreground">{location.pathname}</span> não foi encontrado. Volte para o acesso principal ou regresse à página anterior.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button type="button" onClick={() => navigate(-1)} variant="outline" data-hover-button>
              <span>Voltar</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
              </span>
            </Button>
            <Button type="button" onClick={() => navigate("/")} data-hover-button>
              <span>Ir para o início</span>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
                <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
              </span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
