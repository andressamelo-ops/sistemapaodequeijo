-- ============================================================
-- Banco de dados: Análise e Liberação de Pão de Queijo
-- Compatível com MySQL 8+ e MariaDB 10.4+
-- Use este arquivo em qualquer MySQL na nuvem (Railway, Aiven,
-- PlanetScale, FreeSQLDatabase, ClearDB, etc.)
-- ============================================================

CREATE DATABASE IF NOT EXISTS pao_de_queijo
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pao_de_queijo;

-- Desativa checagens temporariamente para importação limpa
SET FOREIGN_KEY_CHECKS = 0;
SET UNIQUE_CHECKS = 0;

-- ------------------------------------------------------------
-- Tabela: usuarios
-- ------------------------------------------------------------
DROP TABLE IF EXISTS fotos;
DROP TABLE IF EXISTS analises;
DROP TABLE IF EXISTS lotes;
DROP TABLE IF EXISTS usuarios;

CREATE TABLE usuarios (
  id          CHAR(36)     NOT NULL,
  nome        VARCHAR(120) NOT NULL,
  email       VARCHAR(254) NOT NULL,
  senha_hash  VARCHAR(255) NOT NULL,
  perfil      ENUM('Analista','Gestor') NOT NULL,
  criado_em   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Tabela: lotes
-- ------------------------------------------------------------
CREATE TABLE lotes (
  id               CHAR(36)     NOT NULL,
  numero_lote      VARCHAR(80)  NOT NULL,
  data_fabricacao  DATE         NOT NULL,
  produto          VARCHAR(120) NOT NULL,
  status           VARCHAR(40)  NOT NULL,
  observacoes      TEXT         DEFAULT NULL,
  criado_em        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_lotes_numero (numero_lote)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Tabela: analises
-- ------------------------------------------------------------
CREATE TABLE analises (
  id                  CHAR(36)     NOT NULL,
  lote_id             CHAR(36)     DEFAULT NULL,
  data_analise        DATE         NOT NULL,
  resultado           VARCHAR(40)  NOT NULL,
  observacoes         TEXT         DEFAULT NULL,
  dados_fisicos       JSON         NOT NULL,
  avaliacao_sensorial JSON         NOT NULL,
  criado_em           DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_analises_lote (lote_id),
  CONSTRAINT fk_analises_lote
    FOREIGN KEY (lote_id) REFERENCES lotes (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Tabela: fotos
-- ------------------------------------------------------------
CREATE TABLE fotos (
  id              CHAR(36)     NOT NULL,
  analise_id      CHAR(36)     DEFAULT NULL,
  caminho_arquivo LONGTEXT     NOT NULL,
  legenda         VARCHAR(150) DEFAULT NULL,
  data_upload     DATE         NOT NULL,
  criado_em       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_fotos_analise (analise_id),
  CONSTRAINT fk_fotos_analise
    FOREIGN KEY (analise_id) REFERENCES analises (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
SET UNIQUE_CHECKS = 1;

-- ============================================================
-- DADOS DE EXEMPLO (opcional)
-- Você pode apagar estes INSERTs se quiser começar zerado.
-- ============================================================

INSERT INTO usuarios (id, nome, email, senha_hash, perfil, criado_em) VALUES
('20437108-5d29-4264-869c-8697e51da1a5', 'sadsad', 'andressa.messsslo@escola.pr.gov.br',
 'scrypt$6b80d393a2846063a23d5646d0d12032$cedf751218e043b49a2946892dd6da9cc2275c48d86579d5d339200f5c492f7f61cc8c2ad2e2d5d1161b1fc8a297ad062d71cb249968a382b1197eff0f6522b2',
 'Gestor', '2026-11-14 00:39:25.000'),
('40896246-3ca4-402c-afde-5ffa06b9c965', 'Usuario Teste', 'teste_1794615942974@exemplo.com',
 'scrypt$50f3d92e9965031f2fdec0e5d9b2cb8e$d8c857c16dc45932c636c01b2c95f1fd464be67ff21da82ce4208fc25f816cf5b1e28887e1706c74a039b8f6675cc480f70243b852f2f51d59463b764e26b09b',
 'Analista', '2026-11-14 00:25:42.000'),
('4d48ab1c-f0d8-4518-8810-5fca79c2c862', 'andresa', 'andressa.melo@escola.pr.gov',
 'scrypt$757bbcde68fc77fa8035ea47b8d0cb6c$9d68faf95785a59ad560f46e2465d2baab749577283dcd7d1d2a664857752b56bc3c0e4db0c3ea0adc5b928d6ba35ffde2b6ed60cf2c8fb89e9f6cfe385517d2',
 'Analista', '2026-11-19 22:45:53.000'),
('89fba247-04fb-434c-ad1c-8fbdcb304f80', 'andresa', 'andressa.melo@escola.pr.gov.br',
 'scrypt$e899905a92d22530f4be39e51d689d7c$a795c90f9faa3e79c246ad46dbd3437ae9eeaabebd88d635d0c8b446e7209dea482309f93d6209936874beb1ff69bb1ee33569aadc652e27658a76b1dbf9149f',
 'Analista', '2026-11-14 00:39:00.000');

INSERT INTO lotes (id, numero_lote, data_fabricacao, produto, status, observacoes, criado_em) VALUES
('6a54f722-348f-420f-a526-b32192b51df2', '123456', '2026-11-23', '6025c', 'Liberado', NULL, '2026-11-24 01:16:18.000');

INSERT INTO analises (id, lote_id, data_analise, resultado, observacoes, dados_fisicos, avaliacao_sensorial, criado_em) VALUES
('9dc1d0fa-803f-4519-b660-b9d814f937cc',
 '6a54f722-348f-420f-a526-b32192b51df2',
 '2026-11-24',
 'Aprovado',
 NULL,
 '{"peso":23,"tamanho":3.9,"crescimento":2}',
 '{"visual":null,"olfato":null,"sabor":null,"textura":null}',
 '2026-11-24 01:17:12.000');

-- Observação: a foto de exemplo (base64 grande) foi omitida de propósito
-- para facilitar o import em bancos gratuitos com limite de tamanho.
-- Você pode cadastrar fotos normalmente pelo sistema depois de subir.

-- Fim do script
SELECT 'Banco pao_de_queijo criado com sucesso!' AS status;
