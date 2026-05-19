# Clínica Global Diagnostic — Portal Clínico Digital

## Visão Geral

Plataforma digital de telemedicina para a **Clínica Global Diagnostic**, localizada em Luanda, Angola. 
O sistema conecta pacientes, médicos e administradores através de um portal web com agendamento de consultas, 
triagem por IA, videochamadas, mensagens em tempo real e gestão de prontuários.

- **Nome do Projeto:** `vite_react_shadcn_ts` (branding: "Clínica Global Diagnostic")
- **Site:** https://www.clinicaglobaldiagnostic.co.ao/
- **Idioma da UI:** Português (pt-PT)
- **Público-alvo:** Pacientes, Médicos e Administradores em Luanda, Angola
- **Endereço:** Lar do Patriota, Lote n.º 11, Luanda, Angola
- **Telefones:** +244 922 406 709 / +244 941 810 959
- **Email:** geral@clinicaglobaldiagnostic.co.ao

---

## Stack Tecnológica

| Categoria | Tecnologia | Versão | Propósito |
|---|---|---|---|
| Framework | React | ^18.3.1 | UI |
| Linguagem | TypeScript | ^5.8.3 | Tipagem |
| Build | Vite | ^5.4.19 | Bundler/dev server |
| Roteamento | React Router DOM | ^6.30.1 | Rotas SPA |
| CSS | Tailwind CSS | ^3.4.17 | Estilização utility-first |
| Componentes | shadcn/ui (Radix) | — | Primitivos acessíveis |
| Animações | GSAP + Framer Motion | — | Animações profissionais |
| Backend/Database | Supabase | — | Auth, DB, Storage, Realtime, Edge Functions |
| State (server) | TanStack React Query | — | Cache de dados do servidor |
| Formulários | React Hook Form + Zod | — | Validação |
| Ícones | Phosphor Icons + Lucide | — | Iconografia |
| Testes | Vitest + Playwright | — | Unitários + E2E |
| Compilador | SWC (via Vite plugin) | ^3.11.0 | Build rápido |
| Lint | ESLint (flat config) | ^9.32.0 | Qualidade de código |

---

## Estrutura do Projeto

```
E:\apps\13\Projecto-Final\
├── index.html                  # Entry point HTML
├── package.json                # Dependências e scripts
├── vite.config.ts              # Config Vite (porta 8080, alias @, code splitting)
├── tailwind.config.ts          # Tokens de design customizados
├── components.json             # Config shadcn/ui
├── .env                        # Variáveis de ambiente (Supabase)
│
├── src/
│   ├── main.tsx                # Entry point React
│   ├── App.tsx                 # Providers, rotas lazy-loaded
│   ├── index.css               # Tailwind + variáveis CSS + animações
│   ├── styles/global.css       # CSS customizado (glass, marquee, shells)
│   │
│   ├── pages/                  # Páginas (lazy-loaded)
│   │   ├── LandingPage.tsx       # Landing page pública
│   │   ├── Login.tsx             # Login com seleção de papel
│   │   ├── Messages.tsx          # Mensagens em tempo real
│   │   ├── VideoCall.tsx         # Videochamada PeerJS
│   │   ├── NotFound.tsx          # 404
│   │   ├── register/             # Registro (Individual, Família, Médico)
│   │   ├── patient/              # Dashboard, Consultas, Triagem IA, Histórico
│   │   ├── doctor/               # Dashboard, Agenda, Pacientes
│   │   └── admin/                # Dashboard admin
│   │
│   ├── components/             # Componentes compartilhados (EN)
│   │   ├── ui/                 # 51 primitivos shadcn/ui
│   │   ├── AppSidebar.tsx, BottomNavigation.tsx, MobileLayout.tsx
│   │   ├── ProtectedRoute.tsx, ProfilePictureUpload.tsx
│   │   └── auth/AuthShell.tsx
│   │
│   ├── componentes/            # Duplicatas dos componentes em português
│   │
│   ├── contexts/AuthContext.tsx  # Contexto de autenticação
│   ├── hooks/                  # Hooks customizados
│   │   ├── use-mobile.tsx
│   │   ├── useLuxuryMotion.ts   # GSAP animations
│   │   ├── useNotifications.ts  # Realtime notifications
│   │   └── useRealtimeMessages.ts
│   │
│   ├── lib/                    # Utilitários
│   │   ├── utils.ts             # cn() helper
│   │   ├── appointmentNotifications.ts
│   │   └── videoCallRoom.ts
│   │
│   ├── content/clinic.ts       # Dados da clínica (nome, endereço, especialidades)
│   │
│   └── integrations/supabase/
│       ├── client.ts           # Cliente Supabase
│       └── types.ts            # Tipos gerados do banco
│
├── supabase/
│   ├── config.toml             # Config do projeto Supabase
│   ├── migrations/             # 10 migrações SQL
│   └── functions/              # Edge Functions (Deno)
│       ├── ai-triage/           # Triagem com IA (Groq)
│       └── create-video-room/   # Salas de vídeo (Daily.co)
│
└── public/                     # Estáticos (favicon, robots.txt, GIFs)
```

---

## Rotas da Aplicação

| Path | Página | Acesso |
|---|---|---|
| `/` | LandingPage | Público |
| `/login` | Login | Público |
| `/registro/individual` | IndividualRegister | Público |
| `/registro/familia` | FamilyRegister | Público |
| `/registro/medico` | DoctorRegister | Público |
| `/paciente` | PatientDashboard | paciente |
| `/paciente/triagem` | AITriage | paciente |
| `/paciente/historico` | HealthTimeline | paciente |
| `/paciente/consultas` | PatientAppointments | paciente |
| `/medico` | DoctorDashboard | medico |
| `/medico/agenda` | DoctorSchedule | medico |
| `/medico/pacientes` | DoctorPatients | medico |
| `/admin` | AdminDashboard | admin |
| `/mensagens` | Messages | autenticado |
| `/videochamada` | VideoCall | autenticado |
| `*` | NotFound | Público |

---

## Sistema de Autenticação

### Fluxo
1. **Registro:** SignUp via Supabase Auth → trigger SQL auto-atribui papel `paciente`
2. **Registro Médico:** SignUp + update manual na tabela `user_roles` para `medico`
3. **Login:** AuthContext busca `profiles` e `user_roles` → define papel com prioridade: admin > medico > paciente
4. **Proteção:** Componente `ProtectedRoute` verifica session + allowedRoles

### Contas Demo
- **Paciente:** demopaciente@gmail.com / demopaciente
- **Médico:** demo.medico@gmail.com / demo.medico

---

## Banco de Dados (Supabase PostgreSQL)

### Tabelas

| Tabela | Finalidade | Colunas principais |
|---|---|---|
| `profiles` | Perfil do usuário | id, name, email, phone, birthdate, avatar_url, plan (gratuito) |
| `user_roles` | RBAC | user_id, role (app_role: paciente, medico, admin) |
| `appointments` | Consultas | patient_id, doctor_id, specialty, appointment_date, status (agendada, concluida, cancelada), type (Presencial, Teleconsulta) |
| `triage_sessions` | Resultados de triagem IA | patient_id, symptoms, ai_summary (jsonb), urgency_level, recommended_specialty, is_emergency, status |
| `triage_conversations` | Chat por sessão de triagem | patient_id, session_id, role (user/assistant), content |
| `ai_triage_messages` | Tabela legada de mensagens | patient_id, role, content |
| `messages` | Mensagens diretas | sender_id, receiver_id, content, is_read |
| `notifications` | Notificações in-app | user_id, title, body, type, is_read, data (jsonb) |
| `medical_files` | Arquivos médicos | patient_id, file_name, file_path, file_type (exam, report, prescription), description |
| `video_calls` | Chamadas de vídeo | appointment_id, room_url, room_name, patient_id, doctor_id, status (waiting, active, completed) |
| `call_logs` | Log de chamadas | caller_id, recipient_id, status (ringing, answered, missed, declined) |

### RLS (Row Level Security)
- Todas as tabelas têm RLS ativado
- Pacientes veem apenas seus próprios dados
- Médicos veem pacientes atribuídos
- Administradores veem tudo
- Função auxiliar `has_role(user_id, role)` para políticas

### Realtime
- Canais ativos para: `messages`, `notifications`, `appointments`

### Storage
- `avatars` — bucket público para fotos de perfil
- `medical-files` — bucket privado para documentos médicos

### Migrações (10 arquivos)
1. Schema inicial completo (tabelas, RLS, triggers, buckets, realtime)
2. Políticas de visibilidade de perfil
3. Bucket avatars com políticas CRUD
4. AI triage messages + RLS + índice
5. Todos podem ver todos os papéis
6. Médicos gerenciam consultas + realtime appointments
7. Tabela triage_conversations
8. Fluxo de claim/cancel de consultas + constraints de unicidade
9. Pacientes podem deletar dados de triagem
10. Unicidade de consultas por paciente

---

## Funcionalidades Detalhadas

### 1. Landing Page (`/`)
Página pública com hero section (vídeo MP4 de fundo), branding da clínica, especialidades médicas (14 especialidades), serviços (análises clínicas, farmácia, fisioterapia, mamografia, TAC), depoimentos e CTA para login/registro.

### 2. Login e Registro
- Tela de login com seleção de papel (Paciente/Médico/Admin) e contas demo
- Registro individual (paciente) com formulário completo
- Registro familiar (criação de conta para grupo familiar)
- Registro médico com validação de CRM/credenciais
- Layout split-screen com imagem/video decorativo

### 3. Dashboard do Paciente (`/paciente`)
- Visão geral com métricas de saúde em bento grid
- Próximas consultas, notificações, atalhos rápidos
- Timeline de saúde, resumo de atividades

### 4. Triagem com IA (`/paciente/triagem`)
- Chat com IA médica (Groq Llama 3.3 70B) via streaming (SSE)
- Assistente pergunta sobre sintomas um de cada vez
- Regras: sem diagnósticos definitivos, sugere especialidades e urgência
- Gera resumo estruturado com `<TRIAGE_RESULT>` (symptoms, urgency_level, recommended_specialty, is_emergency)
- Oferece agendamento com `<BOOK_APPOINTMENT>`
- Modo de voz (Web Speech API: reconhecimento + síntese)
- Sessões de chat persistentes (histórico lateral, criar/carregar/deletar)
- Sugestões rápidas (quick prompts)
- Agendamento direto do resultado da triagem

### 5. Consultas do Paciente (`/paciente/consultas`)
- Booking step-by-step (especialidade → data → horário → confirmar) em slide-over panel
- Filtro por data, especialidade, status
- Visualizar histórico de consultas passadas e futuras
- Cancelamento de consultas
- Prevenção de conflitos (double-booking) via cliente + constraints no banco

### 6. Histórico de Saúde (`/paciente/historico`)
- Timeline visual de eventos de saúde
- Consultas passadas, triagens, arquivos médicos

### 7. Dashboard do Médico (`/medico`)
- Fila de pacientes e notificações em tempo real
- Próximas consultas do dia
- Atalhos para agenda, pacientes, videochamada

### 8. Agenda do Médico (`/medico/agenda`)
- Visualização de consultas (hoje, próximas, passadas)
- Reivindicar consultas não atribuídas (claim)
- Realizar teleconsultas
- Cancelar consultas

### 9. Pacientes do Médico (`/medico/pacientes`)
- Diretório de pacientes atribuídos
- Dossiê com histórico e arquivos médicos

### 10. Dashboard Admin (`/admin`)
- Estatísticas gerais da clínica
- Visão geral de usuários, consultas, atividades

### 11. Mensagens (`/mensagens`)
- Chat em tempo real (Supabase Realtime) entre paciente e médico
- Descoberta automática de contatos baseada em histórico + papéis
- Split view (desktop): lista de contatos + conversa
- Mobile: tela cheia na conversa ativa
- Badges de mensagens não lidas
- Convite de videochamada dentro do chat (VideoCallCard)
- Deleção de mensagens

### 12. Videochamada (`/videochamada`)
- **PeerJS:** Peer-to-peer WebRTC com servidores STUN do Google
- Sala padrão: `"SaudeConectada_Demo_2026"`
- Controles: microfone, câmera, desligar
- Convites enviados via mensagem estruturada (`video_call_invite`)
- **Alternativa:** Edge Function `create-video-room` via Daily.co
  - Cria sala com expiração de 1h, chat e screenshare
  - Registra na tabela `video_calls`
  - Requer autenticação JWT

### 13. Notificações
- Em tempo real via Supabase Realtime
- Tipos: appointment_new, appointment_reminder, info, urgencia
- Marcar como lida / marcar todas lidas
- Notificações push via Web Notification API (convites de vídeo)
- Lembrete automático: 24h e 1h antes da consulta

### 14. Upload de Foto de Perfil
- Componente `ProfilePictureUpload`
- Upload para bucket `avatars` no Supabase Storage
- Preview e crop

---

## Edge Functions (Deno / Supabase)

### ai-triage
- **Endpoint:** POST /functions/v1/ai-triage
- **Propósito:** Proxy para Groq API (Llama 3.3 70B Versatile)
- **Auth:** `verify_jwt = true`
- **Input:** `{ messages: [{ role, content }] }` 
- **Output:** Stream SSE da resposta da IA
- **Variável de ambiente necessária:** `GROQ_API_KEY`
- **Tratamento de erros:** 429 (rate limit), 402 (créditos insuficientes), 500 (erro genérico)

### create-video-room
- **Endpoint:** POST /functions/v1/create-video-room
- **Propósito:** Criar sala de vídeo via Daily.co
- **Auth:** `verify_jwt = false` (usa Authorization header para verificar user)
- **Input:** `{ patient_id, doctor_id }`
- **Output:** `{ room_url, room_name, video_call? }`
- **Variáveis de ambiente necessárias:** `DAILY_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- Sala expira em 1h, max 4 participantes, chat e screenshare habilitados

---

## Sistema de Design

### Paleta de Cores
- Tons sage (verde clínico), neutros quentes, tons pastel
- Fundos mesh gradient, glass morphism
- Tema claro apenas (dark mode configurado mas não implementado)

### Tipografia
- **Outfit:** Font-family principal (títulos e corpo)
- **Monospace:** Métricas clínicas e dados numéricos
- Importadas via @fontsource

### Animações
- **GSAP:** Transições de rota, scroll-triggered reveals, hover cards (parallax lift), magnetic buttons (cursor tracking), marquee infinito
- **Framer Motion:** Spring physics em bento cards, AnimatePresence em modals/sidebars
- **CSS:** breathe, pulse-ring, float, shimmer, shimmer-slide, pulse-soft, marquee

### Componentes
- 51 primitivos shadcn/ui (acordeão, diálogo, dropdown, popover, tabs, sidebar, etc.)
- Sistema de notificação dual: sonner (principal) + toast shadcn/ui
- Layout responsivo: sidebar desktop + bottom navigation mobile
- Componentes em português (src/componentes/) — duplicatas em PT

---

## Notas Arquiteturais

1. **Componentes duplicados:** Existem versões em inglês (`src/components/`) e português (`src/componentes/`) dos mesmos componentes — sugere migração incompleta ou linhas de desenvolvimento paralelas.

2. **Assets duplicados:** `src/assets/` e `src/recursos/` contêm arquivos praticamente idênticos.

3. **Code Splitting:** Todas as páginas são lazy-loaded com `React.lazy()` + `Suspense`. Vite configurado com chunks manuais para react, framer-motion e supabase.

4. **Sem camada de serviços:** Chamadas à API Supabase são feitas diretamente de componentes/páginas, sem camada de serviço centralizada.

5. **Tipos TypeScript:** Gerados automaticamente do schema Supabase em `integrations/supabase/types.ts`.

6. **Porta de desenvolvimento:** 8080 (configurada no vite.config.ts)

7. **Scripts disponíveis:**
   - `npm run dev` — Servidor de desenvolvimento
   - `npm run build` — Build de produção
   - `npm run preview` — Preview do build
   - `npm run lint` — ESLint
   - `npm run test` — Vitest
   - `npm run test:e2e` — Playwright

---

## Infraestrutura Supabase

- **Project ID:** `itjqauaizzetcalgvuoh`
- **Região:** eu-west-1
- **Status:** ACTIVE_HEALTHY
- **Database:** PostgreSQL 17.6.1
- **URL:** https://itjqauaizzetcalgvuoh.supabase.co
- **Chave anônima:** JWT padrão do projeto
- **Organização:** frksdybpyagokhqbptnj

---

## Especialidades Médicas (14)

Clínica Geral, Cardiologia, Dermatologia, Gastroenterologia, Ginecologia, Neurologia, Oftalmologia, Ortopedia, Pediatria, Pulmonologia, Urologia, Medicina Interna, Nefrologia, Psicologia

## Serviços da Clínica (5)

Análises Clínicas, Farmácia, Fisioterapia, Mamografia, TAC / Tomografia Computorizada
