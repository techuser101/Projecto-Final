# Clínica Global Diagnostic — Manual de Design e Especificação de UX
> Documento de referência único para o desenvolvimento frontend. Toda decisão de interface deve ser validada aqui antes de ser implementada.

---

## 0. Filosofia do Projecto

Este é o portal digital de uma clínica real em Luanda, Angola. O produto deve comunicar **confiança médica, modernidade e clareza** — não deve parecer um template genérico nem uma demo de portfólio.

### O que este produto É:
- Uma plataforma clínica profissional e funcional
- Minimalista, calma e centrada no utilizador
- Visualmente consistente com o sector de saúde digital moderno (semelhante a Doctolib, Teladoc, ou a app da Unilabs)

### O que este produto NÃO É:
- Um painel de gestão empresarial genérico
- Uma UI com gradientes por todo o lado
- Uma app que parece "feita por IA" com cards dentro de cards dentro de cards
- Uma interface de "clínica de idosos" com cores beges e fontes grandes

---

## 1. Sistema Visual (Tokens de Design)

### 1.1 Paleta de Cores

Usar as variáveis CSS abaixo em **todo o projecto** sem excepção. Nunca usar valores hardcoded de cor.

```css
:root {
  /* Cores primárias */
  --color-primary:        #2563EB;   /* Azul médico — acções principais, CTAs */
  --color-primary-light:  #DBEAFE;   /* Fundo de badges e estados */
  --color-primary-dark:   #1D4ED8;   /* Hover em botões primários */

  /* Cores de apoio (verde clínico) */
  --color-accent:         #0D9488;   /* Teal — confirmações, saúde, sucesso */
  --color-accent-light:   #CCFBF1;

  /* Superfícies */
  --color-bg:             #F8FAFC;   /* Fundo da página */
  --color-surface:        #FFFFFF;   /* Cards, modais, painéis */
  --color-surface-2:      #F1F5F9;   /* Fundo de inputs, linhas alternadas */

  /* Bordas */
  --color-border:         #E2E8F0;
  --color-border-strong:  #CBD5E1;

  /* Tipografia */
  --color-text:           #0F172A;   /* Texto principal */
  --color-text-2:         #475569;   /* Texto secundário / labels */
  --color-text-3:         #94A3B8;   /* Placeholders, hints */

  /* Estado — Urgência */
  --color-danger:         #DC2626;
  --color-danger-light:   #FEE2E2;

  /* Estado — Aviso */
  --color-warning:        #D97706;
  --color-warning-light:  #FEF3C7;

  /* Estado — Sucesso */
  --color-success:        #059669;
  --color-success-light:  #D1FAE5;

  /* Sombras */
  --shadow-sm:  0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md:  0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05);
  --shadow-lg:  0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.04);
}
```

### 1.2 Tipografia

A fonte principal é **Outfit** (já instalada via @fontsource). Usar apenas esta escala — não inventar tamanhos arbitrários.

| Token         | Tamanho | Peso  | Uso                                    |
|---------------|---------|-------|----------------------------------------|
| `text-xs`     | 12px    | 400   | Metadata, timestamps, hints            |
| `text-sm`     | 14px    | 400   | Labels, corpo secundário               |
| `text-base`   | 16px    | 400   | Corpo principal, parágrafos            |
| `text-lg`     | 18px    | 500   | Subtítulos de card, nome de médico     |
| `text-xl`     | 20px    | 600   | Títulos de secção                      |
| `text-2xl`    | 24px    | 700   | Título de página, nome do utilizador   |
| `text-3xl`    | 30px    | 700   | Cabeçalho de hero ou dashboard         |

**Regra crítica:** Nunca usar mais de 3 tamanhos de texto diferentes numa única vista.

### 1.3 Espaçamento e Raio

```
Padding de card:       p-5 (20px) no desktop, p-4 (16px) no mobile
Gap entre cards:       gap-4 (16px)
Raio de card:          rounded-xl (12px)
Raio de botão:         rounded-lg (8px)
Raio de input:         rounded-lg (8px)
Raio de badge/chip:    rounded-full
Largura máxima layout: max-w-7xl (1280px) centrado
```

### 1.4 Sombras — Regras de Uso

- `shadow-sm` — inputs em foco, chips, avatares
- `shadow-md` — cards de conteúdo principal (consultas, médicos, mensagens)
- `shadow-lg` — modais, dropdowns, painéis deslizantes (slide-over)
- **Nunca** usar `shadow-2xl` ou `drop-shadow` em elementos de UI regulares

---

## 2. Arquitectura de Navegação

### 2.1 Layout Híbrido (obrigatório)

| Breakpoint   | Comportamento                                               |
|--------------|-------------------------------------------------------------|
| `lg` (≥1024px) | Sidebar fixa à esquerda (240px), conteúdo à direita        |
| `< lg`         | Bottom navigation com 5 ícones, sem sidebar                |

A sidebar e o bottom nav nunca devem aparecer simultaneamente.

### 2.2 Itens de Navegação por Papel

**Paciente Individual**
```
Início | Triagem | Consultas | Mensagens | Perfil
```

**Família**
```
Início | Dependentes | Consultas | Mensagens | Perfil
```

**Médico**
```
Início | Agenda | Pacientes | Mensagens | Perfil
```

**Admin**
```
Início | Consultas | Utilizadores | Médicos | Estatísticas
```

### 2.3 Sidebar (Desktop)

```
┌─────────────────────────┐
│  [Logo]  Clínica Global  │
│  Diagnostic              │
├─────────────────────────┤
│                         │
│  ● Início               │ ← activo: fundo --color-primary-light, texto --color-primary, weight 600
│  ○ Triagem              │ ← inactivo: texto --color-text-2, hover fundo --color-surface-2
│  ○ Consultas            │
│  ○ Mensagens    [3]     │ ← badge de não lidas
│  ○ Perfil               │
│                         │
├─────────────────────────┤
│  [Avatar] João Silva    │
│  Paciente               │
│  [Sair]                 │
└─────────────────────────┘
```

### 2.4 Bottom Navigation (Mobile)

5 ícones centrados com label abaixo. O ícone activo usa `--color-primary`. Nunca usar mais de 5 itens. Badge de notificação (círculo vermelho pequeno) sobre o ícone de Mensagens quando há mensagens não lidas.

---

## 3. Regras de UX — NÃO NEGOCIÁVEIS

Estas regras vêm directamente da especificação do produto. Qualquer componente que as viole deve ser corrigido.

### Regra 1: Mensagens só desbloqueiam após consulta marcada
- Se o utilizador não tem nenhuma consulta: a página `/mensagens` mostra um estado vazio com:
  - Ícone ilustrativo (não um ícone genérico de chat)
  - Título: **"Nenhuma conversa disponível ainda."**
  - Subtítulo: **"As mensagens ficam disponíveis após marcar uma consulta."**
  - Botão: **"Marcar Consulta"** → redireciona para `/paciente/consultas`
- Após marcar consulta: o médico correspondente aparece automaticamente na lista de contactos

### Regra 2: Videochamadas NUNCA dentro de Mensagens
- Remover qualquer `VideoCallCard`, botão de vídeo ou convite de chamada da interface de mensagens
- Videochamadas acontecem **exclusivamente** dentro de `/paciente/consultas` e `/medico/agenda`
- O botão "Entrar na Consulta" (paciente) / "Iniciar Consulta" (médico) aparece na card da consulta quando a hora se aproxima

### Regra 3: Notificações NÃO são mensagens
- Lembretes de consulta (ex: "A sua consulta começa em 30 minutos.") aparecem:
  - Na área de notificações do topbar (sino)
  - No dashboard
  - Na página de consultas
  - **Nunca** no chat de mensagens

### Regra 4: Triagem urgente NÃO agenda automaticamente
- Quando `is_emergency: true`, mostrar um banner de urgência vermelho:
  ```
  ⚠️ "Os seus sintomas podem necessitar de atenção médica urgente."
  ```
- Abaixo do banner, um botão: **"Marcar Consulta Urgente"**
- O sistema nunca deve navegar automaticamente para o booking sem acção do utilizador

### Regra 5: Consultas são o centro da experiência
- Todo o fluxo (triagem → mensagem → videochamada) passa pelas consultas
- O dashboard de qualquer papel deve ter as consultas como elemento de destaque

---

## 4. Ecrãs por Papel — Especificação Detalhada

---

### 4.1 Ecrã de Boas-Vindas / Selecção de Papel

**Rota:** `/login`

**Estrutura:**
```
┌───────────────────────────────────────────────┐
│  [Logo + Nome da Clínica centrado no topo]    │
│                                               │
│  "Bem-vindo ao Portal Clínico"                │
│  "Seleccione o seu perfil para continuar."    │
│                                               │
│  ┌──────────┐  ┌──────────┐                  │
│  │ Paciente │  │  Família  │                  │
│  └──────────┘  └──────────┘                  │
│  ┌──────────┐  ┌──────────┐                  │
│  │  Médico  │  │  Admin   │                  │
│  └──────────┘  └──────────┘                  │
│                                               │
│  [Não tem conta? Registar-se]                 │
└───────────────────────────────────────────────┘
```

**Design das cards de papel:**
- Cada card tem: ícone grande (Phosphor), nome do papel, descrição curta de 1 linha
- Hover: ligeiro `translateY(-2px)` + `shadow-md`
- Clique: abre o formulário de login específico (não navega para outra página)
- Animação: as 4 cards aparecem com `staggered fade-in-up` (delay de 80ms entre cada uma)

**Formulário de login (aparece abaixo da selecção ou em slide-down):**
- Input email + password
- Botão "Entrar" com loading state (spinner dentro do botão)
- Link "Esqueceu a palavra-passe?"
- Separador + contas demo (apenas em dev/staging)

---

### 4.2 Dashboard do Paciente

**Rota:** `/paciente`

**Estrutura da página:**
```
[Saudação + nome]               [Ícone de notificações]
"Bom dia, João."

┌─────────────────────┐  ┌──────────────────────┐
│ PRÓXIMA CONSULTA    │  │  TRIAGEM IA           │
│ Cardiologia         │  │  "Como se sente hoje?" │
│ Dr. Manuel Costa    │  │  [Iniciar Triagem →]   │
│ Amanhã, 10:00       │  └──────────────────────┘
│ [Entrar na Consulta]│
└─────────────────────┘

┌─────────────────────────────────────────────┐
│ CONSULTAS RECENTES                          │
│  • Dermatologia — 3 Jan 2026 — Concluída    │
│  • Clínica Geral — 20 Dez 2025 — Concluída  │
│  [Ver todas →]                              │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│ ACÇÕES RÁPIDAS                              │
│  [Marcar Consulta] [Triagem IA] [Mensagens] │
└─────────────────────────────────────────────┘
```

**Notas de implementação:**
- "Próxima Consulta" só aparece se existir uma consulta futura. Se não existir, substituir por CTA "Marcar a sua primeira consulta"
- O botão "Entrar na Consulta" só fica activo 15 minutos antes da hora
- A card de Triagem IA usa uma cor de fundo subtil (`--color-primary-light`) para se destacar sem ser agressiva

---

### 4.3 Triagem com IA

**Rota:** `/paciente/triagem`

**Layout:**
- Ecrã dividido no desktop: painel esquerdo (histórico de sessões, 280px) + área de chat principal
- No mobile: ecrã inteiro no chat, botão hambúrguer para abrir histórico de sessões

**Interface do chat:**
- Mensagens do utilizador: alinhadas à direita, fundo `--color-primary`, texto branco, `rounded-2xl rounded-br-sm`
- Mensagens da IA: alinhadas à esquerda, fundo `--color-surface-2`, texto `--color-text`, `rounded-2xl rounded-bl-sm`
- Avatar da IA: ícone de estetoscópio (Phosphor) num círculo teal
- Input: campo de texto com placeholder "Descreva os seus sintomas..." + botão enviar + botão microfone

**Estado de resultado da triagem:**

Para `urgency_level: low`:
```
┌──────────────────────────────────────────────┐
│ ✅  Resultado da Triagem                      │
│  Especialidade recomendada: Clínica Geral    │
│  Nível: Acompanhamento                       │
│  [Marcar Consulta →]                         │
└──────────────────────────────────────────────┘
```

Para `is_emergency: true`:
```
┌──────────────────────────────────────────────┐
│ ⚠️  Atenção — Possível Urgência              │  ← fundo --color-danger-light, borda --color-danger
│  "Os seus sintomas podem necessitar de        │
│   atenção médica urgente."                   │
│  [Marcar Consulta Urgente →]                 │  ← botão vermelho
└──────────────────────────────────────────────┘
```

**Regra:** O sistema nunca navega automaticamente. O utilizador decide.

---

### 4.4 Consultas do Paciente

**Rota:** `/paciente/consultas`

**Tabs:** `Próximas` | `Passadas` | `Canceladas`

**Card de consulta:**
```
┌─────────────────────────────────────────────────┐
│  [Avatar médico]  Dr. Manuel Costa              │
│                   Cardiologia                   │
│  📅 15 Mai 2026   🕙 10:00                      │
│  [Badge: Teleconsulta]  [Badge: Agendada]        │
│                                                 │
│  [Entrar na Consulta]        [Cancelar]         │
└─────────────────────────────────────────────────┘
```

- "Entrar na Consulta" só fica activo quando faltam ≤ 15 min para a consulta. Antes disso, fica `disabled` com tooltip "Disponível 15 minutos antes".
- Badge de status usa cores de sistema: Agendada → azul, Concluída → verde, Cancelada → cinzento

**Fluxo de marcação (Slide-over panel — abre da direita):**

```
Passo 1: Escolher Especialidade
  → Grid de especialidades em chips/botões (2 colunas)

Passo 2: Escolher Médico disponível
  → Lista de médicos com nome, foto e disponibilidade

Passo 3: Escolher Data
  → Calendário simples, dias sem disponibilidade em disabled

Passo 4: Escolher Hora
  → Grid de slots horários (ex: 09:00, 09:30, 10:00...)

Passo 5: Confirmar
  → Resumo: Médico, Especialidade, Data, Hora
  → [Confirmar Consulta] → Loading → Sucesso com toast
```

Barra de progresso visível no topo do painel (4 passos).

---

### 4.5 Mensagens

**Rota:** `/mensagens`

**Estado vazio (sem consultas marcadas):**
```
┌────────────────────────────────────────────┐
│                                            │
│         [Ícone: envelope + calendário]     │
│                                            │
│    "Nenhuma conversa disponível ainda."    │
│                                            │
│    "As mensagens ficam disponíveis após    │
│     marcar uma consulta."                 │
│                                            │
│         [Marcar Consulta]                  │
│                                            │
└────────────────────────────────────────────┘
```

**Estado activo (com consulta marcada):**

Layout desktop (split-view):
```
┌──────────────────┬──────────────────────────────┐
│ CONVERSAS        │  Dr. Manuel Costa             │
│                  │  Cardiologia                  │
│ ┌──────────────┐ ├──────────────────────────────┤
│ │ Dr. Manuel   │ │                              │
│ │ Costa        │ │   [mensagens do chat]        │
│ │ "Olá, como…" │ │                              │
│ │ 14:32    [2] │ ├──────────────────────────────┤
│ └──────────────┘ │ [campo de texto] [enviar]    │
└──────────────────┴──────────────────────────────┘
```

**Regras críticas das mensagens:**
- **Sem botões de vídeo** dentro do chat. Ponto final.
- **Sem notificações de consulta** dentro do chat
- Suporta: texto, anexos (documentos/imagens médicas)
- Timestamps discretos (texto-3, text-xs) agrupados por dia
- Mensagens lidas: tick duplo subtil

---

### 4.6 Dashboard do Médico

**Rota:** `/medico`

Foco operacional — o médico precisa de ver o que tem para hoje de forma imediata.

```
[Bom dia, Dr. Costa — Segunda, 15 Mai 2026]

┌───────────────────────────┐  ┌──────────────────────────┐
│  HOJE                     │  │  FILA DE ESPERA           │
│  3 consultas agendadas    │  │  2 pacientes a aguardar   │
│  1 em curso               │  │  [Ver Fila →]             │
└───────────────────────────┘  └──────────────────────────┘

┌─────────────────────────────────────────────────┐
│  AGENDA DE HOJE                                 │
│  ─────────────────────────────────────────────  │
│  10:00  João Silva       Cardiologia  [Iniciar] │
│  11:00  Ana Rodrigues    Neurologia   [Iniciar] │
│  14:00  Carlos Neto      Clínica Geral [Iniciar]│
└─────────────────────────────────────────────────┘
```

- "Iniciar Consulta" só activo quando faltam ≤ 15 min
- Consultas não atribuídas (sem médico) aparecem numa secção "Disponíveis para Reclamar" com botão [Aceitar]

---

### 4.7 Agenda do Médico

**Rota:** `/medico/agenda`

**Tabs:** `Hoje` | `Próximas` | `Passadas`

Cada card de consulta mostra:
- Nome + avatar do paciente
- Hora e especialidade
- Botão "Iniciar Consulta" (activo apenas nos 15 min antes)
- Botão "Ver Detalhes do Paciente"
- Botão "Cancelar" (para consultas futuras)

---

### 4.8 Pacientes do Médico

**Rota:** `/medico/pacientes`

Lista de pacientes que já tiveram consulta com este médico.

Cada linha/card: foto + nome + data da última consulta + badge de especialidade + botão "Ver Dossiê"

O dossiê do paciente (modal ou página dedicada) mostra:
- Informação básica (nome, idade, contacto)
- Histórico de consultas com este médico
- Arquivos médicos enviados pelo paciente

---

### 4.9 Dashboard do Role Família

**Rota:** `/familia` (ou `/paciente` com contexto família)

```
[Conta da Família Silva]

┌────────────────────────────────────────────┐
│ DEPENDENTES                                │
│ ┌──────────┐  ┌──────────┐  ┌───────────┐ │
│ │  Ana     │  │  Pedro   │  │  [+ Novo] │ │
│ │  8 anos  │  │  34 anos │  │           │ │
│ └──────────┘  └──────────┘  └───────────┘ │
└────────────────────────────────────────────┘

[Seleccione um dependente para ver as suas consultas]
```

Após seleccionar dependente: mostra o dashboard/consultas desse dependente.

**Secções:**
- **Início:** visão geral familiar com selector de dependente
- **Dependentes:** gerir lista (adicionar, editar)
- **Consultas:** filtrado por dependente seleccionado
- **Mensagens:** pertence à conta familiar (não ao dependente)
- **Perfil:** perfil do responsável familiar

---

### 4.10 Dashboard Admin

**Rota:** `/admin`

Simples, funcional, sem complexidade excessiva.

```
┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│  Total   │  │ Consultas│  │  Médicos │  │Pacientes │
│Consultas │  │  Hoje    │  │  Online  │  │  Activos │
│   128    │  │    12    │  │    4     │  │    87    │
└──────────┘  └──────────┘  └──────────┘  └──────────┘

┌────────────────────────────┐  ┌──────────────────────┐
│ CONSULTAS RECENTES         │  │ MÉDICOS ONLINE        │
│ Lista das últimas 10       │  │ Lista com status      │
└────────────────────────────┘  └──────────────────────┘
```

**O admin NÃO pode:**
- Eliminar médicos ou pacientes
- Editar branding ou configurações da plataforma

**O admin PODE:**
- Ver estatísticas
- Monitorizar consultas
- Ver lista de utilizadores e médicos

---

## 5. Padrões de Componentes

### 5.1 Cards

Todo o card principal usa:
```css
background: var(--color-surface);
border: 1px solid var(--color-border);
border-radius: 12px; /* rounded-xl */
box-shadow: var(--shadow-md);
padding: 20px; /* p-5 */
```

**Nunca** usar `shadow-2xl` ou múltiplas bordas num único card.

### 5.2 Botões

| Variante    | Uso                                    | Visual                                           |
|-------------|----------------------------------------|--------------------------------------------------|
| `primary`   | Acção principal da página              | Fundo `--color-primary`, texto branco            |
| `secondary` | Acção secundária                       | Fundo transparente, borda `--color-border-strong`|
| `ghost`     | Acções terciárias, links               | Sem fundo nem borda, hover fundo surface-2       |
| `danger`    | Cancelar, eliminar                     | Fundo `--color-danger`, texto branco             |
| `disabled`  | Estado inactivo                        | Opacidade 50%, cursor `not-allowed`              |

**Regra de tamanho:** `h-10` (40px) por defeito, `h-9` (36px) em contextos compactos. Nunca `h-8` para botões com texto.

Loading state: spinner dentro do botão (substituir o texto, não adicionar ao lado).

### 5.3 Badges de Estado

```
Agendada:   fundo --color-primary-light   texto --color-primary   rounded-full px-3 py-1 text-xs font-medium
Concluída:  fundo --color-success-light   texto --color-success
Cancelada:  fundo --color-surface-2       texto --color-text-2
Urgente:    fundo --color-danger-light    texto --color-danger
```

### 5.4 Inputs e Formulários

```css
input, textarea, select {
  background: var(--color-surface);
  border: 1px solid var(--color-border-strong);
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 14px;
  color: var(--color-text);
}

input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
  outline: none;
}
```

Labels sempre **acima** do input, nunca como placeholder que desaparece. O placeholder é texto de exemplo, não a label.

### 5.5 Estados Vazios (Empty States)

Todos os estados vazios devem ter:
1. Um ícone ilustrativo (Phosphor, tamanho 48px, cor `--color-text-3`)
2. Título em `--color-text`, `text-lg`, weight 500
3. Subtítulo em `--color-text-2`, `text-sm`
4. (Opcional) Botão de acção principal

Nunca mostrar uma lista vazia sem contexto.

### 5.6 Notificações / Toasts

- Sucesso: ícone check + fundo verde claro (sonner já configurado)
- Erro: ícone X + fundo vermelho claro
- Info: ícone info + fundo azul claro
- Duração: 4 segundos por defeito
- Posição: `bottom-right` no desktop, `bottom-center` no mobile

### 5.7 Loading States

- Listas/cards: usar skeleton loaders (barras cinzentas animadas), nunca spinners centralizados para conteúdo de página
- Botões: spinner substituindo o texto do botão
- Página inteira: `Suspense` com skeleton do layout, nunca ecrã branco ou apenas "Carregando..."

---

## 6. Animações — Regras de Uso

O projecto usa GSAP + Framer Motion. Usar com parcimónia — não animar por animar.

### O que animar:
- Entrada de página: `fade + translateY(8px)` com duração 200ms
- Cards numa grid: `stagger` com 60ms de diferença
- Modais/sidebars: `slide + fade` na entrada e saída
- Hover em cards de acção: `translateY(-2px)` suave
- Botões: feedback de pressão subtil (`scale(0.98)` em click)

### O que NÃO animar:
- Listas de mensagens (cada nova mensagem não deve animar)
- Inputs e formulários
- Loading states (apenas pulse CSS, sem GSAP)
- Elementos que já estão visíveis no ecrã (não re-animar no re-render)

---

## 7. Responsividade

### Breakpoints (Tailwind padrão)
```
sm:  640px
md:  768px
lg:  1024px  ← ponto de transição sidebar/bottom-nav
xl:  1280px
```

### Regras para mobile:
- Bottom nav fixo, `h-16` (64px), fundo `--color-surface`, borda superior `--color-border`
- Padding inferior em todas as páginas: `pb-20` para não sobrepor o bottom nav
- Cards em coluna única (`grid-cols-1`)
- Títulos de página menores (`text-xl` em vez de `text-2xl`)
- Slide-over pannels ocupam 100% da largura no mobile

### Regras para desktop:
- Sidebar fixa, `w-60` (240px)
- Conteúdo principal com `ml-60` e `max-w-7xl` centrado
- Grid de cards: 2 ou 3 colunas conforme o contexto

---

## 8. Anti-Padrões — O que Evitar

Esta secção é tão importante quanto as anteriores.

### Visual
- ❌ Gradientes em backgrounds de cards regulares (apenas em elementos hero ou ilustrativos)
- ❌ Cards dentro de cards dentro de cards (máximo 2 níveis de profundidade)
- ❌ Usar cores primárias em mais de 20% dos elementos de um ecrã
- ❌ Ícones diferentes em ecrãs da mesma secção (consistência de biblioteca)
- ❌ Texto branco sobre fundos claros
- ❌ Bordas `border-2` ou `border-4` — apenas `border` (1px) na maioria dos casos

### Comportamento
- ❌ Navegar automaticamente sem acção do utilizador
- ❌ Mostrar botões de acção desactivados sem explicação (sempre um tooltip)
- ❌ Modais que abrem outros modais
- ❌ Forms sem validação em tempo real
- ❌ Accões destrutivas (cancelar consulta) sem confirmação

### Conteúdo
- ❌ Placeholder text como "Lorem ipsum" — usar dados realistas em Português
- ❌ Ícones sem label no mobile
- ❌ Mensagens de erro genéricas ("Erro 500") — usar linguagem humana ("Não foi possível carregar as consultas. Tente novamente.")

---

## 9. Dados de Exemplo para Desenvolvimento

Para manter consistência visual durante o desenvolvimento, usar sempre estes dados de exemplo:

**Médicos:**
- Dr. Manuel Costa — Cardiologia
- Dra. Sofia Mendes — Neurologia
- Dr. António Baptista — Clínica Geral
- Dra. Isabel Ferreira — Pediatria

**Pacientes:**
- João Silva — 34 anos
- Ana Rodrigues — 28 anos
- Carlos Neto — 45 anos

**Consultas (datas relativas):**
- Hoje às 10:00 — Cardiologia — Agendada
- Amanhã às 14:30 — Neurologia — Agendada
- 10 Jan 2026 — Clínica Geral — Concluída

---

## 10. Checklist de Revisão de Ecrã

Antes de considerar qualquer ecrã concluído, verificar:

- [ ] Todas as cores usam variáveis CSS (`var(--color-*)`)
- [ ] Existe estado de loading (skeleton)
- [ ] Existe estado vazio com ícone + texto + acção
- [ ] Existe estado de erro com mensagem humana
- [ ] Funciona em mobile (375px) sem overflow horizontal
- [ ] Funciona em desktop (1440px) com sidebar
- [ ] Nenhum botão de vídeo dentro de mensagens
- [ ] Mensagens mostram estado vazio se não houver consulta marcada
- [ ] Triagem urgente mostra banner + botão, não navega sozinha
- [ ] Todo o texto está em Português (pt-PT)
- [ ] Nenhum dado hardcoded (usar dados do Supabase ou do estado de exemplo)
- [ ] Acções destrutivas têm confirmação (dialog)
- [ ] Botões com loading state durante operações assíncronas

---

*Documento criado para o projecto Clínica Global Diagnostic — Portal Clínico Digital.*
*Versão 1.0 — Maio 2026*