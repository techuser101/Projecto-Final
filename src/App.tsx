import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Login from "./pages/Login";
import FamilyRegister from "./pages/register/FamilyRegister";
import IndividualRegister from "./pages/register/IndividualRegister";
import DoctorRegister from "./pages/register/DoctorRegister";
import PatientDashboard from "./pages/patient/PatientDashboard";
import AITriage from "./pages/patient/AITriage";
import HealthTimeline from "./pages/patient/HealthTimeline";
import PatientAppointments from "./pages/patient/PatientAppointments";
import DoctorDashboard from "./pages/doctor/DoctorDashboard";
import DoctorSchedule from "./pages/doctor/DoctorSchedule";
import DoctorPatients from "./pages/doctor/DoctorPatients";
import AdminDashboard from "./pages/admin/AdminDashboard";
import Messages from "./pages/Messages";
import VideoCall from "./pages/VideoCall";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/registro/familia" element={<FamilyRegister />} />
            <Route path="/registro/individual" element={<IndividualRegister />} />
            <Route path="/registro/medico" element={<DoctorRegister />} />
            <Route path="/paciente" element={<ProtectedRoute allowedRoles={["paciente"]}><PatientDashboard /></ProtectedRoute>} />
            <Route path="/paciente/triagem" element={<ProtectedRoute allowedRoles={["paciente"]}><AITriage /></ProtectedRoute>} />
            <Route path="/paciente/historico" element={<ProtectedRoute allowedRoles={["paciente"]}><HealthTimeline /></ProtectedRoute>} />
            <Route path="/paciente/consultas" element={<ProtectedRoute allowedRoles={["paciente"]}><PatientAppointments /></ProtectedRoute>} />
            <Route path="/medico" element={<ProtectedRoute allowedRoles={["medico"]}><DoctorDashboard /></ProtectedRoute>} />
            <Route path="/medico/agenda" element={<ProtectedRoute allowedRoles={["medico"]}><DoctorSchedule /></ProtectedRoute>} />
            <Route path="/medico/pacientes" element={<ProtectedRoute allowedRoles={["medico"]}><DoctorPatients /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/mensagens" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
            <Route path="/videochamada" element={<ProtectedRoute><VideoCall /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
