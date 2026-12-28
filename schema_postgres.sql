-- Schema completo PostgreSQL para o Start.dev
-- Pode ser executado manualmente no psql, pgAdmin, Neon ou Supabase SQL Editor.
-- O app.py também cria essas tabelas automaticamente quando DATABASE_URL está definida no .env.

CREATE TABLE IF NOT EXISTS usuarios (
    id BIGSERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    senha TEXT NOT NULL,
    provedor TEXT DEFAULT 'local',
    nivel_programacao TEXT DEFAULT NULL,
    bio TEXT DEFAULT '',
    github_url TEXT DEFAULT '',
    instagram_url TEXT DEFAULT '',
    data_cadastro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS historico_login (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    metodo TEXT DEFAULT 'local',
    data_login TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projetos (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL CHECK(length(trim(titulo)) BETWEEN 2 AND 80),
    descricao TEXT NOT NULL CHECK(length(trim(descricao)) BETWEEN 2 AND 1000),
    tecnologias TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    publico INTEGER NOT NULL DEFAULT 0 CHECK(publico IN (0, 1)),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS publicacoes (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    texto TEXT NOT NULL CHECK(length(trim(texto)) BETWEEN 1 AND 1000),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS curtidas (
    id BIGSERIAL PRIMARY KEY,
    publicacao_id BIGINT NOT NULL REFERENCES publicacoes(id) ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(publicacao_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS comentarios (
    id BIGSERIAL PRIMARY KEY,
    publicacao_id BIGINT NOT NULL REFERENCES publicacoes(id) ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    texto TEXT NOT NULL CHECK(length(trim(texto)) BETWEEN 1 AND 500),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS seguidores (
    id BIGSERIAL PRIMARY KEY,
    seguidor_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    seguido_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(seguidor_id != seguido_id),
    UNIQUE(seguidor_id, seguido_id)
);

CREATE TABLE IF NOT EXISTS amizades (
    id BIGSERIAL PRIMARY KEY,
    solicitante_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    destinatario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted')),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(solicitante_id != destinatario_id),
    UNIQUE(solicitante_id, destinatario_id)
);

CREATE TABLE IF NOT EXISTS grupos_estudo (
    id BIGSERIAL PRIMARY KEY,
    criador_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nome TEXT NOT NULL CHECK(length(trim(nome)) BETWEEN 3 AND 80),
    descricao TEXT NOT NULL CHECK(length(trim(descricao)) BETWEEN 2 AND 500),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS membros_grupo (
    id BIGSERIAL PRIMARY KEY,
    grupo_id BIGINT NOT NULL REFERENCES grupos_estudo(id) ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    papel TEXT NOT NULL DEFAULT 'membro' CHECK(papel IN ('organizador', 'membro')),
    entrou_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(grupo_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS progresso_gamificacao (
    usuario_id BIGINT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    xp INTEGER NOT NULL DEFAULT 0 CHECK(xp BETWEEN 0 AND 1000000),
    licoes_concluidas INTEGER NOT NULL DEFAULT 0 CHECK(licoes_concluidas BETWEEN 0 AND 10000),
    sequencia INTEGER NOT NULL DEFAULT 0 CHECK(sequencia BETWEEN 0 AND 3650),
    ranking_opt_in INTEGER NOT NULL DEFAULT 0 CHECK(ranking_opt_in IN (0, 1)),
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS redefinicoes_senha (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expira_em TEXT NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cadastros_pendentes (
    email TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    senha TEXT NOT NULL,
    codigo_hash TEXT NOT NULL,
    tentativas INTEGER NOT NULL DEFAULT 0,
    expira_em TEXT NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS comentarios_licao (
    id BIGSERIAL PRIMARY KEY,
    lesson_id TEXT NOT NULL,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    texto TEXT NOT NULL CHECK(length(trim(texto)) BETWEEN 1 AND 500),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_resets (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token_hash TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_projetos_publicos ON projetos(publico, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_publicacoes_recent ON publicacoes(criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_comentarios_publicacao ON comentarios(publicacao_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_comentarios_licao ON comentarios_licao(lesson_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_amizades_destinatario ON amizades(destinatario_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_amizades_pair
    ON amizades(LEAST(solicitante_id, destinatario_id), GREATEST(solicitante_id, destinatario_id));
CREATE INDEX IF NOT EXISTS idx_membros_grupo ON membros_grupo(grupo_id);
