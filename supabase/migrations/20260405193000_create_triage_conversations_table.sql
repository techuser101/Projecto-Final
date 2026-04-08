-- Create triage_conversations table for chat history
create table public.triage_conversations (
    id uuid default gen_random_uuid() primary key,
    patient_id uuid references auth.users not null,
    session_id text not null,
    role text not null check (role in ('user', 'assistant')),
    content text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.triage_conversations enable row level security;

-- Policies
create policy "Patients can view their own triage conversations"
    on public.triage_conversations for select
    using (auth.uid() = patient_id);

create policy "Patients can insert their own triage conversations"
    on public.triage_conversations for insert
    with check (auth.uid() = patient_id);

create index idx_triage_conversations_patient_session on public.triage_conversations(patient_id, session_id);
create index idx_triage_conversations_created_at on public.triage_conversations(created_at);