-- Script SQL para o Unity Tax Manager (Gestor Tributário)

CREATE DATABASE IF NOT EXISTS unity_tax_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE unity_tax_db;

-- Tabela de Empresas
CREATE TABLE IF NOT EXISTS empresas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cnpj VARCHAR(18) NOT NULL UNIQUE,
    razao_social VARCHAR(255) NOT NULL,
    regime_tributario ENUM('Simples Nacional', 'Lucro Presumido', 'Lucro Real') NOT NULL,
    uf CHAR(2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cnpj (cnpj),
    INDEX idx_uf (uf)
) ENGINE=InnoDB;

-- Tabela de Produtos
CREATE TABLE IF NOT EXISTS produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    ncm VARCHAR(10) NOT NULL,
    cst VARCHAR(3) DEFAULT '000',
    cfop_padrao VARCHAR(4) DEFAULT '5102',
    preco DECIMAL(15, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ncm (ncm)
) ENGINE=InnoDB;

-- Tabela de Regras Tributárias
CREATE TABLE IF NOT EXISTS regras_tributarias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ncm VARCHAR(10),
    origem CHAR(2) NOT NULL,
    destino CHAR(2) NOT NULL,
    tipo_operacao ENUM('entrada', 'saida') NOT NULL,
    icms_aliquota DECIMAL(5, 2) DEFAULT 0.00,
    pis_aliquota DECIMAL(5, 2) DEFAULT 0.00,
    cofins_aliquota DECIMAL(5, 2) DEFAULT 0.00,
    ipi_aliquota DECIMAL(5, 2) DEFAULT 0.00,
    cfop_sugerido VARCHAR(4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_regra (ncm, origem, destino, tipo_operacao),
    INDEX idx_regra_busca (ncm, origem, destino)
) ENGINE=InnoDB;

-- Tabela de Logs de Auditoria
CREATE TABLE IF NOT EXISTS logs_calculo (
    id INT AUTO_INCREMENT PRIMARY KEY,
    empresa_origem_id INT,
    empresa_destino_id INT,
    produto_id INT,
    payload_entrada JSON,
    resultado_calculo JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_origem_id) REFERENCES empresas(id),
    FOREIGN KEY (empresa_destino_id) REFERENCES empresas(id),
    FOREIGN KEY (produto_id) REFERENCES produtos(id)
) ENGINE=InnoDB;

-- Dados Iniciais de Exemplo (Regra Interestadual SP -> RJ)
INSERT IGNORE INTO regras_tributarias (ncm, origem, destino, tipo_operacao, icms_aliquota, pis_aliquota, cofins_aliquota, ipi_aliquota, cfop_sugerido)
VALUES ('61091000', 'SP', 'RJ', 'saida', 12.00, 1.65, 7.60, 0.00, '6102');
