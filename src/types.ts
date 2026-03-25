/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Empresa {
  id?: number;
  cnpj: string;
  razao_social: string;
  regime_tributario: 'Simples Nacional' | 'Lucro Presumido' | 'Lucro Real';
  uf: string;
}

export interface Produto {
  id?: number;
  nome: string;
  ncm: string;
  cst: string;
  cfop_padrao: string;
  preco: number;
}

export interface RegraTributaria {
  id?: number;
  ncm: string;
  origem: string;
  destino: string;
  tipo_operacao: 'entrada' | 'saida';
  icms_aliquota: number;
  pis_aliquota: number;
  cofins_aliquota: number;
  ipi_aliquota: number;
  cfop_sugerido: string;
}

export interface CalculoInput {
  produto_id: number;
  empresa_origem_id: number;
  empresa_destino_id: number;
  tipo_operacao: 'entrada' | 'saida';
}

export interface CalculoOutput {
  produto: string;
  ncm: string;
  origem: string;
  destino: string;
  base_calculo: number;
  icms: {
    aliquota: number;
    valor: number;
  };
  pis: {
    aliquota: number;
    valor: number;
  };
  cofins: {
    aliquota: number;
    valor: number;
  };
  ipi: {
    aliquota: number;
    valor: number;
  };
  cfop: string;
  difal?: {
    aliquota_interna_destino: number;
    aliquota_inter: number;
    valor: number;
  };
  total_impostos: number;
  valor_liquido: number;
  validacao_fiscal: string;
}
