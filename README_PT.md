# Cuidar+ - Sistema de Marcação de Consultas Médicas

## 📋 Sobre o Projeto

Aplicação desenvolvida para facilitar a marcação de consultas médicas entre pacientes e profissionais de saúde. O sistema permite que pacientes agendem consultas, visualizem o seu histórico médico e comuniquem-se com médicos de forma simples e intuitiva.

## 🚀 Tecnologias Utilizadas

### Frontend
- **React 18** - Framework principal para construção da interface
- **TypeScript** - Tipagem estática para maior segurança do código
- **Vite** - Build tool rápida e moderna
- **Tailwind CSS** - Framework CSS para estilização rápida
- **shadcn/ui** - Componentes UI reutilizáveis
- **Framer Motion** - Animações suaves e profissionais

### Backend & Infraestrutura
- **Supabase** - Banco de dados PostgreSQL, autenticação e storage
- **React Router DOM** - Navegação entre páginas
- **React Query** - Gestão de estado e cache de dados

### Ferramentas Adicionais
- **Phosphor Icons** - Ícones modernos e consistentes
- **Zod** - Validação de esquemas
- **React Hook Form** - Gestão de formulários
- **Sonner** - Notificações toast

## 📁 Estrutura do Projeto

```
src/
├── components/          # Componentes reutilizáveis
│   ├── ui/             # Componentes base (botões, inputs, etc.)
│   └── DashboardShell.tsx   # Layout principal do dashboard
├── pages/              # Páginas da aplicação
│   ├── patient/        # Área do paciente
│   │   ├── PatientDashboard.tsx    # Dashboard principal
│   │   ├── PatientAppointments.tsx # Gestão de consultas
│   │   ├── AITriage.tsx            # Triagem com IA
│   │   └── HealthTimeline.tsx      # Histórico de saúde
│   ├── doctor/         # Área do médico
│   ├── family/         # Área da família
│   └── admin/          # Área administrativa
├── contexts/           # Contextos React (Auth, etc.)
├── hooks/              # Custom hooks
├── lib/                # Utilitários e configurações
└── integrations/       # Integrações externas (Supabase)
```

## 🎯 Funcionalidades Principais

### Para Pacientes
- ✅ Marcação de consultas online
- ✅ Visualização de histórico médico
- ✅ Chat com médicos
- ✅ Triagem inteligente com IA
- ✅ Notificações de consultas
- ✅ Perfil de utilizador

### Para Médicos
- ✅ Gestão de agenda
- ✅ Histórico de pacientes
- ✅ Comunicação com pacientes
- ✅ Gestão de consultas

### Para Família
- ✅ Acompanhamento de membros da família
- ✅ Marcação de consultas para dependentes
- ✅ Histórico familiar

## 🛠️ Como Executar

### Pré-requisitos
- Node.js 18+
- npm ou yarn

### Instalação

1. **Clonar o repositório**
```bash
git clone <url-do-repositorio>
cd Projecto-Final
```

2. **Instalar dependências**
```bash
npm install
```

3. **Configurar variáveis de ambiente**
Criar ficheiro `.env` na raiz:
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_key
```

4. **Executar em modo desenvolvimento**
```bash
npm run dev
```

5. **Aceder à aplicação**
Abrir http://localhost:8080 no browser

## 📱 Screenshots

*Dashboard do Paciente*
- Estatísticas de saúde
- Próximas consultas
- Acesso rápido às funcionalidades

## 🤝 Contribuição

1. Fazer fork do projeto
2. Criar branch para a funcionalidade (`git checkout -b feature/nova-funcionalidade`)
3. Commit das alterações (`git commit -m 'Adicionar nova funcionalidade'`)
4. Push para o branch (`git push origin feature/nova-funcionalidade`)
5. Abrir Pull Request

## 📝 Notas de Desenvolvimento

- O código utiliza TypeScript para maior segurança
- Componentes seguem padrão de atomic design
- Estilos utilizam Tailwind com classes customizadas
- Animações com Framer Motion para melhor UX
- Ícones da biblioteca Phosphor React
- Sistema de notificações com Sonner

## 📄 Licença

Este projeto está sob licença MIT.

---

Desenvolvido com ❤️ para facilitar o acesso aos cuidados de saúde.
