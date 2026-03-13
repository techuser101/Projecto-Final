import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Login from "./pages/Login";
import FamilyRegister from "./pages/register/FamilyRegister";
import IndividualRegister from "./pages/register/IndividualRegister";
import PatientDashboard from "./pages/patient/PatientDashboard";
import AITriage from "./pages/patient/AITriage";
import HealthTimeline from "./pages/patient/HealthTimeline";
import PatientAppointments from "./pages/patient/PatientAppointments";
import DoctorDashboard from "./pages/doctor/DoctorDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import Messages from "./pages/Messages";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/registro/familia" element={<FamilyRegister />} />
          <Route path="/registro/individual" element={<IndividualRegister />} />
          <Route path="/paciente" element={<PatientDashboard />} />
          <Route path="/paciente/triagem" element={<AITriage />} />
          <Route path="/paciente/historico" element={<HealthTimeline />} />
          <Route path="/paciente/consultas" element={<PatientAppointments />} />
          <Route path="/medico" element={<DoctorDashboard />} />
          <Route path="/medico/agenda" element={<PatientAppointments />} />
          <Route path="/medico/pacientes" element={<HealthTimeline />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/mensagens" element={<Messages />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
