# Clínica Global Diagnostic — Servidor API

Backend REST da aplicação de telemedicina, desenvolvido em **Python** com **FastAPI** e **PostgreSQL**.

## Estrutura

```
servidor/
├── main.py              # Arranque do servidor
├── core/
│   ├── config.py        # Configurações (.env)
│   ├── conexao.py       # Ligação à base de dados
│   └── security.py      # Validação de palavras-passe e tokens
├── models/              # Modelos Pydantic dos pedidos/respostas
├── routers/             # Endpoints da API
├── services/            # Lógica de negócio e acesso à BD
├── middleware/          # Registo de pedidos HTTP
└── utils/               # Funções auxiliares
```

## Requisitos

- Python 3.11 ou superior
- PostgreSQL 15+
- Base de dados criada com os scripts em `01_Base_de_Dados/`

## Instalação

```bash
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
copy .env.example .env       # Ajustar DATABASE_URL
uvicorn main:app --reload --port 8000
```

Documentação interactiva: http://localhost:8000/docs

## Principais endpoints

| Método | Caminho | Descrição |
|--------|---------|-----------|
| POST | `/api/v1/auth/login` | Iniciar sessão |
| POST | `/api/v1/auth/register` | Criar conta |
| GET | `/api/v1/auth/me` | Perfil do utilizador |
| GET | `/api/v1/appointments` | Listar consultas |
| POST | `/api/v1/appointments/create` | Marcar consulta |
| POST | `/api/v1/triage/analyze` | Analisar sintomas |
| GET | `/api/v1/messages/{id}` | Mensagens |
| GET | `/api/v1/notifications` | Notificações |

## Autor

Projeto final — Clínica Global Diagnostic, Luanda.
