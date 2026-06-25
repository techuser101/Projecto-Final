# Base de Dados — Clínica Global Diagnostic

Scripts SQL para PostgreSQL usados pelo servidor FastAPI (`backend/`).

## Ficheiros

| Ficheiro | Descrição |
|----------|-----------|
| `esquema_completo.sql` | Cria todas as tabelas, tipos e funções |
| `dados_exemplo.sql` | Notas para dados de teste |

## Instalação

```bash
createdb clinica_global
psql -d clinica_global -f esquema_completo.sql
```

Configure a ligação em `backend/.env`:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/clinica_global
```

## Tabelas principais

- `utilizadores` — contas e palavras-passe
- `profiles` — perfis (paciente, médico, família)
- `user_roles` — papéis (`paciente`, `medico`, `admin`, `familia`)
- `dependents` — membros do agregado familiar
- `appointments` — consultas
- `triage_sessions` / `triage_conversations` — triagem
- `messages`, `notifications`, `video_calls`
