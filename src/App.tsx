import { Suspense, lazy, useEffect, useRef } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import "@/index.css";

import gsap from "gsap";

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
const Messages = lazy(() => import("./pages/Messages"));
const VideoCall = lazy(() => import("./pages/VideoCall"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const PageFallback = () => (
  <div className="medical-backdrop flex min-h-[100dvh] items-center justify-center px-4">
    <div className="surface-shell w-full max-w-sm">
      <div className="surface-core flex flex-col items-center px-8 py-10 text-center">
        <div className="mb-4 h-14 w-14 rounded-full border-2 border-[hsl(var(--primary)/0.18)] border-t-[hsl(var(--primary))] animate-spin" />
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">loading route</p>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Aplicando a nova interface clínica.</p>
      </div>
    </div>
  </div>
);

const AmbientBackdrop = () => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden">
    <div className="mesh-orb left-[-12%] top-[-10%] h-[24rem] w-[24rem] bg-[rgba(163,196,188,0.14)]" />
    <div className="mesh-orb bottom-[-16%] right-[-10%] h-[26rem] w-[26rem] bg-[rgba(163,196,188,0.10)]" />
    <div className="page-grid absolute inset-0 opacity-40" />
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
          y: 18,
          filter: "blur(12px)",
        },
        {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.8,
          ease: "power3.out",
        },
      );
    }, transitionRef);

    return () => ctx.revert();
  }, [location.pathname]);

  return <div ref={transitionRef}>{children}</div>;
};

const AppRoutes = () => {
  const location = useLocation();

  return (
    <div className="medical-backdrop relative min-h-[100dvh] overflow-x-hidden text-foreground">
      <a
        href="#app-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground"
      >
        Ir para o conteúdo
      </a>
      <AmbientBackdrop />
      <main id="app-content" className="relative z-10">
        <Suspense fallback={<PageFallback />}>
          <Routes location={location} key={location.pathname}>
            <Route
              path="/"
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
  console.log("[v0] App component rendering");
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
