-- MoodMap – Schema para Supabase Postgres
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- Replica exactamente las entidades JPA del backend original (Spring Boot)

create table if not exists users (
  id             serial primary key,
  first_name     text,
  last_name      text,
  username       text unique not null,
  password       text not null,       -- bcrypt hash
  secret_question text,
  secret_answer  text
);

create table if not exists chat_session (
  id         bigserial primary key,
  user_id    int not null references users(id) on delete cascade,
  started_at timestamp not null default now(),
  ended_at   timestamp
);

create table if not exists chat_message (
  id        bigserial primary key,
  session_id bigint not null references chat_session(id) on delete cascade,
  message   text,
  from_user boolean not null default true,
  timestamp timestamp not null default now()
);

-- En la versión portfolio el summary se guarda sin generación de IA
create table if not exists chat_report (
  id           bigserial primary key,
  session_id   bigint unique not null references chat_session(id) on delete cascade,
  summary      text,
  generated_at timestamp not null default now()
);
