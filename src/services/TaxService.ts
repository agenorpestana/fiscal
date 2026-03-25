/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { CalculoInput, CalculoOutput, Empresa, Produto, RegraTributaria } from "../types";

export class TaxService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  }

  /**
   * Função principal de cálculo tributário
   */
  public async calcularImposto(
    produto: Produto,
    origem: Empresa,
    destino: Empresa,
    tipoOperacao: 'entrada' | 'saida',
    regra?: RegraTributaria
  ): Promise<CalculoOutput> {
    const baseCalculo = produto.preco;
    
    // Alíquotas padrão caso não haja regra específica
    let icmsAliq = regra?.icms_aliquota || 0;
    let pisAliq = regra?.pis_aliquota || 0;
    let cofinsAliq = regra?.cofins_aliquota || 0;
    let ipiAliq = regra?.ipi_aliquota || 0;
    let cfop = regra?.cfop_sugerido || produto.cfop_padrao;

    // Lógica Simplificada de PIS/COFINS por Regime
    if (!regra) {
      if (origem.regime_tributario === 'Lucro Real') {
        pisAliq = 1.65;
        cofinsAliq = 7.60;
      } else if (origem.regime_tributario === 'Lucro Presumido') {
        pisAliq = 0.65;
        cofinsAliq = 3.00;
      }
    }

    // Lógica de ICMS Interestadual (Simplificada)
    // Se origem != destino, aplica alíquota interestadual (7% ou 12%)
    if (origem.uf !== destino.uf && !regra) {
      const ufsSulSudeste = ['SP', 'RJ', 'MG', 'PR', 'RS', 'SC', 'ES'];
      if (ufsSulSudeste.includes(origem.uf)) {
        icmsAliq = 12.00;
      } else {
        icmsAliq = 7.00;
      }
    }

    const valorIcms = (baseCalculo * icmsAliq) / 100;
    const valorPis = (baseCalculo * pisAliq) / 100;
    const valorCofins = (baseCalculo * cofinsAliq) / 100;
    const valorIpi = (baseCalculo * ipiAliq) / 100;

    const totalImpostos = valorIcms + valorPis + valorCofins + valorIpi;

    return {
      produto: produto.nome,
      ncm: produto.ncm,
      origem: origem.uf,
      destino: destino.uf,
      base_calculo: baseCalculo,
      icms: { aliquota: icmsAliq, valor: valorIcms },
      pis: { aliquota: pisAliq, valor: valorPis },
      cofins: { aliquota: cofinsAliq, valor: valorCofins },
      ipi: { aliquota: ipiAliq, valor: valorIpi },
      cfop: cfop,
      total_impostos: totalImpostos,
      valor_liquido: baseCalculo - totalImpostos,
      validacao_fiscal: regra ? "Cálculo baseado em regra específica" : "Cálculo baseado em alíquotas padrão do regime"
    };
  }

  /**
   * IA: Sugerir NCM baseado na descrição
   */
  public async sugerirNCM(descricao: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Como especialista tributário brasileiro, sugira o código NCM (8 dígitos) mais provável para o seguinte produto: "${descricao}". Retorne apenas o código NCM e uma breve justificativa.`,
      });
      return response.text || "Não foi possível sugerir um NCM.";
    } catch (error) {
      console.error("Erro na IA:", error);
      return "Erro ao consultar IA.";
    }
  }

  /**
   * IA: Validar tributação
   */
  public async validarTributacao(dados: any): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analise a seguinte configuração tributária e identifique possíveis inconsistências ou oportunidades de otimização fiscal no Brasil: ${JSON.stringify(dados)}. Foque em NCM, CFOP e alíquotas de ICMS/PIS/COFINS.`,
      });
      return response.text || "Não foi possível validar a tributação.";
    } catch (error) {
      console.error("Erro na IA:", error);
      return "Erro ao validar com IA.";
    }
  }
}
