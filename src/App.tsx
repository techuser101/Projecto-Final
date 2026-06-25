import { Suspense, lazy, useEffect, useRef } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth, AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";
import bgGif from "@/assets/background.gif";
import "@/index.css";

import gsap from "gsap";

const LandingPage = lazy(() => import("./pages/LandingPage"));
const Login = lazy(() => import("./pages/Login"));
const FamilyRegister = lazy(() => import("./pages/register/FamilyRegister"));
const IndividualRegister = lazy(() => import("./pages/register/IndividualRegister"));
const DoctorRegister = lazy(() => import("./pages/register/DoctorRegister"));
const PatientDashboard = lazy(() => import("./pages/patient/PatientDashboard"));
const AITriage = lazy(() => import("./pages/patient/AITriage"));
const HealthTimeline = lazy(() => import("./pages/patient/HealthTimeline"));
const PatientAppointments = lazy(() => import("./pages/patient/PatientAppointments"));
const DoctorDashboard = lazy(() => import("./pages/doctor/DoctorDashboard"));
const DoctorSchedule = lazy(() => import("./pages/doctor/DoctorSchedule"));
const DoctorPatients = lazy(() => import("./pages/doctor/DoctorPatients"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const FamilyDashboard = lazy(() => import("./pages/familia/FamilyDashboard"));
const FamilyDependents = lazy(() => import("./pages/familia/FamilyDependents"));
const FamilyAppointments = lazy(() => import("./pages/familia/FamilyAppointments"));
const Messages = lazy(() => import("./pages/Messages"));
const VideoCall = lazy(() => import("./pages/VideoCall"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const PageFallback = () => (
  <div className="medical-backdrop min-h-[100dvh] px-4 py-6 md:px-6">
    <div className="mx-auto max-w-7xl">
      <div className="mb-8 flex items-center justify-between">
        <div className="space-y-3">
          <div className="h-4 w-48 animate-pulse rounded-lg bg-[var(--color-surface-2)]" />
          <div className="h-3 w-72 animate-pulse rounded-lg bg-[var(--color-surface-2)]" />
        </div>
        <div className="h-10 w-32 animate-pulse rounded-lg bg-[var(--color-surface-2)]" />
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-md)]">
            <div className="flex items-start gap-4">
              <div className="h-11 w-11 animate-pulse rounded-full bg-[var(--color-surface-2)]" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-20 animate-pulse rounded bg-[var(--color-surface-2)]" />
                <div className="h-6 w-12 animate-pulse rounded bg-[var(--color-surface-2)]" />
                <div className="h-3 w-28 animate-pulse rounded bg-[var(--color-surface-2)]" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-md)]">
          <div className="mb-4 h-5 w-36 animate-pulse rounded bg-[var(--color-surface-2)]" />
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--color-surface-2)]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-32 animate-pulse rounded bg-[var(--color-surface-2)]" />
                  <div className="h-3 w-48 animate-pulse rounded bg-[var(--color-surface-2)]" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-md)]">
          <div className="mb-4 h-5 w-28 animate-pulse rounded bg-[var(--color-surface-2)]" />
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--color-surface-2)]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-28 animate-pulse rounded bg-[var(--color-surface-2)]" />
                  <div className="h-3 w-36 animate-pulse rounded bg-[var(--color-surface-2)]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

const RouteTransition = ({ children }: { children: React.ReactNode }) => {
  const transitionRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (!transitionRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        transitionRef.current,
        {
          opacity: 0,
          y: 24,
          scale: 0.98,
          filter: "blur(8px)",
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: "blur(0px)",
          duration: 0.9,
          ease: "cubic-bezier(0.16, 1, 0.3, 1)",
        },
      );
    }, transitionRef);

    return () => ctx.revert();
  }, [location.pathname]);

  return <div ref={transitionRef}>{children}</div>;
};

const AppRoutes = () => {
  const location = useLocation();
  const { session } = useAuth();

  return (
    <div
      className="relative min-h-[100dvh] overflow-x-hidden text-foreground"
      style={{
        background: session ? `url("${bgGif}") center / cover no-repeat fixed` : "transparent",
      }}
    >
      {session && <div className="pointer-events-none fixed inset-0 z-[1] bg-black/20" />}
      <a
        href="#app-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground"
      >
        Ir para o conteúdo
      </a>
      <main id="app-content" className="relative z-10">
        <Suspense fallback={<PageFallback />}>
          <Routes location={location} key={location.pathname}>
            <Route
              path="/"
              element={
                <RouteTransition>
                  <LandingPage />
                </RouteTransition>
              }
            />
            <Route
              path="/login"
              element={
                <RouteTransition>
                  <Login />
                </RouteTransition>
              }
            />
            <Route
              path="/registro/familia"
              element={
                <RouteTransition>
                  <FamilyRegister />
                </RouteTransition>
              }
            />
            <Route
              path="/registro/individual"
              element={
                <RouteTransition>
                  <IndividualRegister />
                </RouteTransition>
              }
            />
            <Route
              path="/registro/medico"
              element={
                <RouteTransition>
                  <DoctorRegister />
                </RouteTransition>
              }
            />
            <Route
              path="/paciente"
              element={
                <ProtectedRoute allowedRoles={["paciente"]}>
                  <RouteTransition>
                    <PatientDashboard />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/paciente/triagem"
              element={
                <ProtectedRoute allowedRoles={["paciente"]}>
                  <RouteTransition>
                    <AITriage />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/paciente/historico"
              element={
                <ProtectedRoute allowedRoles={["paciente"]}>
                  <RouteTransition>
                    <HealthTimeline />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/paciente/consultas"
              element={
                <ProtectedRoute allowedRoles={["paciente"]}>
                  <RouteTransition>
                    <PatientAppointments />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/medico"
              element={
                <ProtectedRoute allowedRoles={["medico"]}>
                  <RouteTransition>
                    <DoctorDashboard />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/medico/agenda"
              element={
                <ProtectedRoute allowedRoles={["medico"]}>
                  <RouteTransition>
                    <DoctorSchedule />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/medico/pacientes"
              element={
                <ProtectedRoute allowedRoles={["medico"]}>
                  <RouteTransition>
                    <DoctorPatients />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <RouteTransition>
                    <AdminDashboard />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/familia"
              element={
                <ProtectedRoute allowedRoles={["familia"]}>
                  <RouteTransition>
                    <FamilyDashboard />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/familia/dependentes"
              element={
                <ProtectedRoute allowedRoles={["familia"]}>
                  <RouteTransition>
                    <FamilyDependents />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/familia/consultas"
              element={
                <ProtectedRoute allowedRoles={["familia"]}>
                  <RouteTransition>
                    <FamilyAppointments />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/mensagens"
              element={
                <ProtectedRoute>
                  <RouteTransition>
                    <Messages />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="/videochamada"
              element={
                <ProtectedRoute>
                  <RouteTransition>
                    <VideoCall />
                  </RouteTransition>
                </ProtectedRoute>
              }
            />
            <Route
              path="*"
              element={
                <RouteTransition>
                  <NotFound />
                </RouteTransition>
              }
            />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
            <PwaInstallPrompt />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
