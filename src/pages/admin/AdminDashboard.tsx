import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Calendar, Activity, XCircle, LogOut, ChevronRight
} from "lucide-react";
import MobileLayout from "@/components/MobileLayout";

const AdminDashboard = () => {
  const navigate = useNavigate();

  const stats = [
    { label: "Consultas", value: "8", sub: "6 agendadas", icon: Calendar, color: "text-primary bg-secondary" },
    { label: "Famílias", value: "6", sub: "3 crianças", icon: Users, color: "text-info bg-info/10" },
    { label: "Médicos Ativos", value: "2", sub: "Todas especialidades", icon: Activity, color: "text-success bg-success/10" },
    { label: "Canceladas", value: "0", sub: "Consultas canceladas", icon: XCircle, color: "text-muted-foreground bg-muted" },
  ];

  const recentAppointments = [
    { patient: "Emma Doe", family: "Doe Family", problem: "Check-up regular", date: "5 Mar, 09:00", doctor: "Dr. Sarah Johnson" },
    { patient: "Liam Doe", family: "Doe Family", problem: "Infecção de ouvido", date: "5 Mar, 11:00", doctor: "Dr. Michael Chen" },
    { patient: "João Silva", family: "Silva Family", problem: "Pressão arterial", date: "10 Mar, 10:00", doctor: "Dra. Emily Rodriguez" },
  ];

  return (
    <MobileLayout role="admin">
      {/* Header */}
      <div className="gradient-hero px-4 pt-6 pb-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-sm text-muted-foreground">Painel Administrativo</p>
            <h1 className="text-2xl font-bold text-foreground">HealthCare Clinic</h1>
          </div>
          <button onClick={() => navigate("/")} className="p-2.5 bg-card rounded-xl shadow-card">
            <LogOut className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat, i) => (
            <div key={i} className="bg-card rounded-xl p-4 shadow-card border border-border">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${stat.color}`}>
                <stat.icon className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs font-semibold text-foreground">{stat.label}</p>
              <p className="text-[10px] text-muted-foreground">{stat.sub}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 space-y-4 -mt-1">
        {/* Recent Appointments */}
        <div>
          <h3 className="font-bold text-foreground mb-3">Consultas Recentes</h3>
          <div className="space-y-2.5">
            {recentAppointments.map((appt, i) => (
              <div key={i} className="bg-card rounded-2xl p-4 border border-border shadow-card">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-sm font-bold text-foreground">{appt.patient}</p>
                    <p className="text-xs text-muted-foreground">{appt.family}</p>
                  </div>
                  <button className="text-xs text-emergency font-medium">Cancelar</button>
                </div>
                <p className="text-xs text-muted-foreground mb-1">{appt.problem}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{appt.date}</span>
                  <span className="text-xs text-primary font-medium">{appt.doctor}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="h-4" />
    </MobileLayout>
  );
};

export default AdminDashboard;
