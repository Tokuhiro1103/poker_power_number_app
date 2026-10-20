create table if not exists power_numbers (
  hand text primary key,
  value integer not null
);

create table if not exists hand_notes (
  hand text primary key,
  body text not null
);

create table if not exists settings (
  key text primary key,
  value jsonb not null
);

create table if not exists answers (
  id bigserial primary key,
  answered_at timestamptz not null default now(),
  format text not null,
  hand text not null,
  stack_bb integer not null,
  ante boolean not null,
  seated integer not null,
  position text not null,
  behind integer not null,
  answer text not null,
  correct boolean not null,
  elapsed_ms integer not null
);

create index if not exists answers_hand_idx on answers (hand);

create table if not exists hand_stats (
  hand text primary key,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  streak integer not null default 0,
  last_answered date,
  next_due date
);
