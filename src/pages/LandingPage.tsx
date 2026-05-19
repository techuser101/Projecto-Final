import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faArrowRight,
  faBaby,
  faBone,
  faBrain,
  faCalendarDays,
  faComments,
  faEye,
  faHeartbeat,
  faLungs,
  faStethoscope,
  faUser,
  faVideo,
} from "@fortawesome/free-solid-svg-icons";

import HeroOrb from "@/components/HeroOrb";
import BrandMark from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import GradientButton from "@/components/GradientButton";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { clinicIdentity, clinicSpecialties } from "@/content/clinic";

const specialtyIconMap: Record<string, IconDefinition> = {
  "Clínica Geral": faStethoscope,
  Cardiologia: faHeartbeat,
  Dermatologia: faEye,
  Gastroenterologia: faStethoscope,
  Ginecologia: faUser,
  Neurologia: faBrain,
  Oftalmologia: faEye,
  Ortopedia: faBone,
  Pediatria: faBaby,
  Pulmonologia: faLungs,
  Urologia: faStethoscope,
  "Medicina Interna": faStethoscope,
  Nefrologia: faHeartbeat,
  Psicologia: faComments,
};

const LandingPage = () => {
  const navigate = useNavigate();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);

  return (
    <div ref={scopeRef} className="min-h-[100dvh] bg-white font-sans">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <BrandMark variant="compact" size="sm" />
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#servicos" className="text-sm font-medium text-slate-600 transition-colors hover:text-blue-600">
              Serviços
            </a>
            <a href="#especialidades" className="text-sm font-medium text-slate-600 transition-colors hover:text-blue-600">
              Especialidades
            </a>
            <a href="#contacto" className="text-sm font-medium text-slate-600 transition-colors hover:text-blue-600">
              Contacto
            </a>
          </nav>
          <GradientButton
            height="40px"
            onClick={() => navigate("/login")}
          >
            Entrar
          </GradientButton>
        </div>
      </header>

      {/* Hero */}
      <section className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50/40 via-transparent to-transparent" />

        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-12 px-4 py-20 sm:px-6 lg:flex-row lg:py-0">
          <div className="flex-1 text-center lg:text-left">
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Consultas médicas
              <br />
              <span className="text-blue-600">online, quando precisar.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-lg text-lg leading-relaxed text-slate-700 lg:mx-0">
              Triagem por IA, videoconsulta e acompanhamento clínico — tudo numa plataforma.
            </p>
            <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row lg:justify-start">
              <GradientButton
                height="48px"
                onClick={() => navigate("/login")}
              >
                Começar agora
                <FontAwesomeIcon icon={faArrowRight} className="ml-2 h-4 w-4" />
              </GradientButton>
              <Button
                type="button"
                variant="outline"
                className="h-12 rounded-lg border-slate-300 px-7 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                onClick={() => document.getElementById("servicos")?.scrollIntoView({ behavior: "smooth" })}
                data-hover-button
              >
                <span>Saber mais</span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-blue-600/12 text-blue-600" data-button-island>
                  <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
                </span>
              </Button>
            </div>
          </div>

          <div className="relative hidden w-[520px] shrink-0 items-center justify-center lg:flex">
            <HeroOrb />
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="bg-blue-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600 sm:text-4xl">{clinicSpecialties.length}</p>
              <p className="mt-1 text-sm font-medium text-slate-600">especialidades</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600 sm:text-4xl">24/7</p>
              <p className="mt-1 text-sm font-medium text-slate-600">Consultas</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600 sm:text-4xl">100%</p>
              <p className="mt-1 text-sm font-medium text-slate-600">online</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="servicos" className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">Como funciona</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-slate-600">
            Da triagem à consulta em três passos simples.
          </p>
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: faComments,
                step: "01",
                title: "Faça triagem com IA",
                desc: "Descreva os seus sintomas e a nossa inteligência artificial avalia a urgência.",
              },
              {
                icon: faCalendarDays,
                step: "02",
                title: "Marque a sua consulta",
                desc: "Escolha o especialista e o horário que melhor se adequa à sua agenda.",
              },
              {
                icon: faVideo,
                step: "03",
                title: "Entre na videoconsulta",
                desc: "Conecte-se com o médico a partir de casa, sem filas nem deslocações.",
              },
            ].map(({ icon, step, title, desc }) => (
              <div
                key={step}
                className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-8 shadow-sm transition-shadow hover:shadow-md"
              >
                <span className="absolute right-4 top-3 text-6xl font-black text-slate-50 select-none">
                  {step}
                </span>

                <div className="relative inline-flex h-13 w-13 items-center justify-center rounded-xl bg-blue-600 p-3.5 shadow-md shadow-blue-600/20">
                  <FontAwesomeIcon icon={icon} className="h-6 w-6 text-white" />
                </div>

                <h3 className="mt-5 text-lg font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Specialties grid */}
      <section id="especialidades" className="bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">As nossas especialidades</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-slate-600">
            Contamos com uma equipa multidisciplinar pronta para o atender.
          </p>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clinicSpecialties.map((specialty) => (
              <div
                key={specialty.name}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors duration-200 group-hover:bg-blue-600 group-hover:text-white">
                  <FontAwesomeIcon
                    icon={specialtyIconMap[specialty.name] || faStethoscope}
                    className="h-5 w-5"
                  />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">{specialty.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{specialty.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA section */}
      <section className="bg-blue-600 py-24">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold text-white">Pronto para cuidar da sua saúde?</h2>
          <p className="mx-auto mt-4 max-w-lg text-blue-100">
            Crie a sua conta gratuita e aceda a consultas online em minutos.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-8 h-12 rounded-lg border-white bg-white px-8 text-sm font-semibold text-blue-600 hover:bg-blue-50"
            onClick={() => navigate("/login")}
            data-hover-button
          >
            <span>Criar conta</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-blue-600/12 text-blue-600" data-button-island>
              <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
            </span>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer id="contacto" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-3">
            <div>
              <BrandMark variant="compact" size="sm" />
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                {clinicIdentity.promise}
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900">Contacto</h4>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                <li>{clinicIdentity.supportPhonesDisplay}</li>
                <li>{clinicIdentity.supportEmail}</li>
                <li>{clinicIdentity.address}</li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900">Horário</h4>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                <li>{clinicIdentity.availability}</li>
                <li className="text-xs text-slate-400">Consultas online disponíveis 24 horas por dia.</li>
              </ul>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-8 sm:flex-row">
            <p className="text-xs text-slate-400">
              &copy; {new Date().getFullYear()} {clinicIdentity.name}. Todos os direitos reservados.
            </p>
            <div className="flex items-center gap-6 text-xs text-slate-400">
              <span className="cursor-pointer transition-colors hover:text-slate-600">Termos</span>
              <span className="cursor-pointer transition-colors hover:text-slate-600">Privacidade</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
