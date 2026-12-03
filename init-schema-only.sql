-- ============================================================
-- Schema apenas (sem dados) - Análise e Liberação de Pão de Queijo
-- ============================================================

CREATE DATABASE IF NOT EXISTS pao_de_queijo
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pao_de_queijo;

SET FOREIGN_KEY_CHECKS = 0;
SET UNIQUE_CHECKS = 0;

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

SELECT 'Schema pao_de_queijo criado com sucesso (vazio)!' AS status;
