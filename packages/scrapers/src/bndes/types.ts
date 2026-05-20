/**
 * Espelho do registro retornado pelo CKAN Datastore do BNDES.
 * Campos presentes no resource "Operações não automáticas".
 */
export interface BndesRecord {
  _id: number;
  cliente: string;
  cnpj: string;
  descricao_do_projeto: string;
  uf: string;
  municipio: string;
  municipio_codigo: number;
  numero_do_contrato: number;
  data_da_contratacao: string; // ISO timestamp "2024-03-01T00:00:00"
  valor_contratado_reais: number;
  valor_desembolsado_reais: number;
  fonte_de_recurso_desembolsos: string;
  custo_financeiro: string;
  juros: number;
  prazo_carencia_meses: number;
  prazo_amortizacao_meses: number;
  modalidade_de_apoio: string;
  forma_de_apoio: string;
  produto: string;
  instrumento_financeiro: string;
  inovacao: string;
  area_operacional: string;
  setor_cnae: string;
  subsetor_cnae_agrupado: string;
  subsetor_cnae_codigo: string;
  subsetor_cnae_nome: string;
  setor_bndes: string;
  subsetor_bndes: string;
  porte_do_cliente: string;
  natureza_do_cliente: string;
  instituicao_financeira_credenciada: string;
  cnpj_da_instituicao_financeira_credenciada: string;
  tipo_de_garantia: string;
  tipo_de_excepcionalidade: string;
  situacao_do_contrato: string;
}

export interface CkanSqlResponse {
  success: boolean;
  error?: unknown;
  result: {
    records: BndesRecord[];
    fields?: unknown[];
  };
}
