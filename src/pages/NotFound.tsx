import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Compass } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: route not found", location.pathname);
  }, [location.pathname]);

  return (
    <div className="medical-backdrop flex min-h-[100dvh] items-center justify-center px-4 py-8">
      <div className="surface-shell w-full max-w-2xl" data-hover-card>
        <div className="surface-core px-8 py-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
            <Compass className="h-7 w-7" weight="duotone" />
          </div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-[hsl(var(--primary-strong))]">404</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.06em] text-foreground md:text-5xl">
            Esta página não está disponível
          </h1>
          <p className="mx-auto mt-4 max-w-[34rem] text-sm leading-7 text-muted-foreground md:text-base">
            O endereço <span className="font-semibold text-foreground">{location.pathname}</span> não foi encontrado. Volte para o acesso principal ou regresse à página anterior.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button type="button" onClick={() => navigate(-1)} variant="outline">
              <ArrowLeft className="h-4 w-4" weight="bold" />
              Voltar
            </Button>
            <Button type="button" onClick={() => navigate("/")}>
              Ir para o início
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
