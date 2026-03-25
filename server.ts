/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response } from "express";
import mysql from "mysql2/promise";
import cors from "cors";
import dotenv from "dotenv";
import { TaxService } from "./src/services/TaxService";
import { CalculoInput, Empresa, Produto, RegraTributaria } from "./src/types";

dotenv.config();

const app = express();
const PORT = 3008; // Conforme solicitado para a VPS
const taxService = new TaxService();

app.use(cors());
app.use(express.json());

// Configuração do Banco de Dados
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "unity_tax_db",
};

const pool = mysql.createPool(dbConfig);

// --- ENDPOINTS PRODUTOS ---
app.get("/api/produtos", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM produtos");
    res.json(rows);
  } catch (error) {
    console.warn("Aviso: Usando dados de exemplo para Produtos (Banco não conectado)");
    res.json([
      { id: 1, nome: "Camiseta Algodão", ncm: "61091000", cst: "000", cfop_padrao: "5102", preco: 50.00 },
      { id: 2, nome: "Calça Jeans", ncm: "62034200", cst: "000", cfop_padrao: "5102", preco: 120.00 }
    ]);
  }
});

app.post("/api/produtos", async (req, res) => {
  const { nome, ncm, cst, cfop_padrao, preco } = req.body;
  try {
    const [result] = await pool.query(
      "INSERT INTO produtos (nome, ncm, cst, cfop_padrao, preco) VALUES (?, ?, ?, ?, ?)",
      [nome, ncm, cst, cfop_padrao, preco]
    );
    res.status(201).json({ id: (result as any).insertId, ...req.body });
  } catch (error) {
    res.status(500).json({ error: "Erro ao cadastrar produto" });
  }
});

// --- ENDPOINTS EMPRESAS ---
app.get("/api/empresas", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM empresas");
    res.json(rows);
  } catch (error) {
    console.warn("Aviso: Usando dados de exemplo para Empresas (Banco não conectado)");
    res.json([
      { id: 1, cnpj: "00.000.000/0001-00", razao_social: "Unity Matriz SP", regime_tributario: "Lucro Real", uf: "SP" },
      { id: 2, cnpj: "00.000.000/0002-00", razao_social: "Cliente RJ", regime_tributario: "Simples Nacional", uf: "RJ" }
    ]);
  }
});

app.post("/api/empresas", async (req, res) => {
  const { cnpj, razao_social, regime_tributario, uf } = req.body;
  try {
    const [result] = await pool.query(
      "INSERT INTO empresas (cnpj, razao_social, regime_tributario, uf) VALUES (?, ?, ?, ?)",
      [cnpj, razao_social, regime_tributario, uf]
    );
    res.status(201).json({ id: (result as any).insertId, ...req.body });
  } catch (error) {
    res.status(500).json({ error: "Erro ao cadastrar empresa" });
  }
});

// --- ENDPOINTS REGRAS ---
app.get("/api/regras", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM regras_tributarias");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar regras" });
  }
});

app.post("/api/regras", async (req, res) => {
  const { ncm, origem, destino, tipo_operacao, icms_aliquota, pis_aliquota, cofins_aliquota, ipi_aliquota, cfop_sugerido } = req.body;
  try {
    const [result] = await pool.query(
      "INSERT INTO regras_tributarias (ncm, origem, destino, tipo_operacao, icms_aliquota, pis_aliquota, cofins_aliquota, ipi_aliquota, cfop_sugerido) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [ncm, origem, destino, tipo_operacao, icms_aliquota, pis_aliquota, cofins_aliquota, ipi_aliquota, cfop_sugerido]
    );
    res.status(201).json({ id: (result as any).insertId, ...req.body });
  } catch (error) {
    res.status(500).json({ error: "Erro ao cadastrar regra" });
  }
});

// --- MOTOR DE CÁLCULO ---
app.post("/api/calcular-imposto", async (req: Request<{}, {}, CalculoInput>, res: Response) => {
  const { produto_id, empresa_origem_id, empresa_destino_id, tipo_operacao } = req.body;

  try {
    // 1. Buscar dados no banco
    let produto, origem, destino;
    try {
      [[produto]] = await pool.query<any[]>("SELECT * FROM produtos WHERE id = ?", [produto_id]);
      [[origem]] = await pool.query<any[]>("SELECT * FROM empresas WHERE id = ?", [empresa_origem_id]);
      [[destino]] = await pool.query<any[]>("SELECT * FROM empresas WHERE id = ?", [empresa_destino_id]);
    } catch (e) {
      console.warn("Usando dados mockados para cálculo");
      produto = { id: 1, nome: "Produto Mock", ncm: "61091000", preco: 100 };
      origem = { uf: "SP", regime_tributario: "Lucro Real" };
      destino = { uf: "RJ", regime_tributario: "Simples Nacional" };
    }

    if (!produto || !origem || !destino) {
      return res.status(404).json({ error: "Produto ou Empresa não encontrada" });
    }

    // 2. Buscar regra específica (prioridade)
    let regra;
    try {
      [[regra]] = await pool.query<any[]>(
        "SELECT * FROM regras_tributarias WHERE ncm = ? AND origem = ? AND destino = ? AND tipo_operacao = ?",
        [produto.ncm, origem.uf, destino.uf, tipo_operacao]
      );
    } catch (e) {
      regra = null;
    }

    // 3. Calcular
    const resultado = await taxService.calcularImposto(produto, origem, destino, tipo_operacao, regra);

    // 4. Logar cálculo
    try {
      await pool.query(
        "INSERT INTO logs_calculo (empresa_origem_id, empresa_destino_id, produto_id, payload_entrada, resultado_calculo) VALUES (?, ?, ?, ?, ?)",
        [empresa_origem_id, empresa_destino_id, produto_id, JSON.stringify(req.body), JSON.stringify(resultado)]
      );
    } catch (e) {
      console.warn("Não foi possível salvar log no banco");
    }

    res.json(resultado);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao processar cálculo tributário" });
  }
});

// --- ENDPOINTS IA ---
app.post("/api/sugerir-ncm", async (req, res) => {
  const { descricao } = req.body;
  if (!descricao) return res.status(400).json({ error: "Descrição é obrigatória" });
  
  const sugestao = await taxService.sugerirNCM(descricao);
  res.json({ sugestao });
});

app.post("/api/validar-tributacao", async (req, res) => {
  const { dados } = req.body;
  if (!dados) return res.status(400).json({ error: "Dados são obrigatórios" });
  
  const analise = await taxService.validarTributacao(dados);
  res.json({ analise });
});

// Iniciar Servidor
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Unity Tax Manager rodando na porta ${PORT}`);
});
