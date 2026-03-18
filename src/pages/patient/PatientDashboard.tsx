import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar, MessageCircle, Activity, Clock, Heart,
  Pill, ChevronRight, Bell, LogOut, Video
} from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import doctorMale from "@/assets/doctor-male.jpg";

const PatientDashboard = () => {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const [showReminder] = useState(true);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <MobileLayout role="paciente">
      {/* Header */}
      <div className="gradient-hero px-4 pt-6 pb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-sm text-muted-foreground">Olá,</p>
            <h1 className="text-2xl font-bold text-foreground">{profile?.name || "Paciente"}</h1>
            <p className="text-xs text-primary font-medium mt-0.5">Global Diagnostic</p>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.9 }}
              className="relative p-2.5 bg-card rounded-xl shadow-card"
            >
              <Bell className="w-5 h-5 text-foreground" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-emergency rounded-full flex items-center justify-center">
                  <span className="text-[10px] font-bold text-emergency-foreground">{unreadCount}</span>
                </span>
              )}
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} onClick={handleLogout} className="p-2.5 bg-card rounded-xl shadow-card">
              <LogOut className="w-5 h-5 text-muted-foreground" />
            </motion.button>
          </div>
        </div>

        {/* CTA Principal */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate("/paciente/triagem")}
          className="w-full gradient-primary rounded-2xl p-5 shadow-button flex items-center gap-4 text-left group"
        >
          <div className="w-12 h-12 bg-primary-foreground/20 rounded-xl flex items-center justify-center">
            <Activity className="w-6 h-6 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <p className="text-primary-foreground font-bold text-base">Iniciar avaliação de saúde</p>
            <p className="text-primary-foreground/80 text-sm">Triagem inteligente com IA</p>
          </div>
          <ChevronRight className="w-5 h-5 text-primary-foreground/60 group-hover:translate-x-1 transition-transform" />
        </motion.button>
      </div>

      <div className="px-4 -mt-2 space-y-4">
        {showReminder && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-warning/10 border border-warning/20 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-warning/20 rounded-xl flex items-center justify-center"><Pill className="w-5 h-5 text-warning" /></div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">Lembrete de medicamento</p>
              <p className="text-xs text-muted-foreground">Tomar Amoxicilina às 14:00</p>
            </div>
            <Clock className="w-4 h-4 text-warning" />
          </motion.div>
        )}

        {/* Health Summary */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-2xl p-5 shadow-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground">Resumo de Saúde</h3>
            <Heart className="w-5 h-5 text-primary" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Última avaliação", value: "Hoje" },
              { label: "Nível de risco", value: "Baixo", valueClass: "text-success" },
              { label: "Sintomas atuais", value: "Nenhum" },
              { label: "Próxima consulta", value: "Agendar" },
            ].map((item, i) => (
              <div key={i} className="bg-secondary rounded-xl p-3">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className={`text-sm font-semibold ${item.valueClass || "text-foreground"}`}>{item.value}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Next Appointment */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-2xl p-5 shadow-card border border-border">
          <h3 className="font-bold text-foreground mb-3">Próxima Consulta</h3>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
              <img src={doctorMale} alt="Dr. Carlos" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-foreground text-sm">Dr. Carlos Mendes</p>
              <p className="text-xs text-muted-foreground">Clínica Geral • Agendar</p>
            </div>
            <Button size="sm" variant="outline" className="rounded-xl text-xs h-8">Ver</Button>
          </div>
        </motion.div>

        {/* Quick Actions */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { icon: Calendar, label: "Consultas", path: "/paciente/consultas" },
            { icon: MessageCircle, label: "Mensagens", path: "/mensagens" },
            { icon: Activity, label: "Histórico", path: "/paciente/historico" },
            { icon: Video, label: "Vídeo", path: "/paciente/consultas" },
          ].map((action, i) => (
            <motion.button
              key={action.label}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.05 }}
              onClick={() => navigate(action.path)}
              className="bg-card rounded-2xl p-3 shadow-card border border-border flex flex-col items-center gap-2 hover:shadow-elevated transition-shadow"
            >
              <div className="w-9 h-9 bg-secondary rounded-xl flex items-center justify-center">
                <action.icon className="w-4 h-4 text-primary" />
              </div>
              <span className="text-[10px] font-semibold text-foreground">{action.label}</span>
            </motion.button>
          ))}
        </div>
      </div>
      <div className="h-4" />
    </MobileLayout>
  );
};

export default PatientDashboard;
