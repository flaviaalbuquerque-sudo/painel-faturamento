import React, { useState, useEffect, useRef } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, addDoc, onSnapshot, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { 
  AlertTriangle, Clock, PlusCircle, ShieldAlert, 
  FileCode, ChevronRight, X, Edit3, Trash2, MessageSquare, Paperclip,
  Home, Send, Filter, ArrowRight,
  Mail, Download, Image as ImageIcon, Bell, BellRing,
  BarChart3, Activity, CheckCircle, CheckSquare, Search, History,
  ArrowUpDown, ArrowUp, ArrowDown, FileText, MessageCircle, ChevronDown
} from 'lucide-react';

// Opções do Filtro Múltiplo de Status
const STATUS_OPTIONS = [
  { value: 'Pendente', label: '🟡 Pendente / Aberto' },
  { value: 'Em Andamento', label: '🔵 Em Andamento' },
  { value: 'Aguardando TI', label: '🟣 Aguardando TI' },
  { value: 'Aguardando Retorno', label: '🟠 Aguardando Retorno' },
  { value: 'Concluído', label: '🟢 Concluído' },
  { value: 'Cancelado', label: '⚪ Cancelado' }
];

// 40 Chamados NTI higienizados preservados na base local
const CHAMADOS_NTI_INICIAIS = [
  { codAtendimento: '', numChamado: '47862', data_abertura: '2025-11-25', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'As contas que foram colocadas em remessa somem da tela, e para encontrar a remessa precisamos procurar através de uma das contas que foram inseridas, para depois selecionar e conseguir entregar a remessa concluindo assim o processo', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Unimed', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '4297364', numChamado: '48162', data_abertura: '2025-11-27', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'atendimento 4297364 SADT que teve alta no dia 25/11/2025 às 11:17h, porém não consegui colocar na esteira, pois a conta não aparece', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Unimed', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '177287', numChamado: '48291', data_abertura: '2025-11-28', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Ao puxar as contas sem remessa na esteira unimed Recife apareceu uma conta 177287 que não está em remessa inforando que já foi gerado xml. Conferi no SAW a guia referente ao atendimento e realmente essa conta não foi postada. Por favor verificar porque ela aparece o status marcado com xml gerado', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Unimed Recife', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '177213', numChamado: '48316', data_abertura: '2025-11-28', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Ocorreu um erro onde 4 contas que já estava em remessa e importada no SAW, a esteira ao puxar as contas pelo filtro sem remessa trouxe na informação e acabou atribuindo as mesmas em outra remessa. Contas: 177213, 177855, 178411, 177208.', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Unimed', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '48335', data_abertura: '2025-11-28', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'ao recalcular as contas está dobrando as diárias dentro da conta', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '48511', data_abertura: '2025-12-01', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Ao puxar as contas por data, percebemos que a esteira está colocando algumas contas fora do período selecionado, o que está ocasionando o não faturamento da conta na data correta, gerando dessa forma atraso no faturamento. Por favor ajustar.', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '177654', numChamado: '50226', data_abertura: '2025-12-10', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Opme não está aparecendo no easyaudit para as auditoras', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Tratativa: problemas operacionais (conta 177654)' },
  { codAtendimento: '179644', numChamado: '50279', data_abertura: '2025-12-10', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'opme, divergencia na quantidade na fatura, no sistema mv.conta 179644', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '52041', data_abertura: '2025-12-31', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Ao selecionar status sincronizar, o filtro não traz todas as contas.', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '4371189', numChamado: '52356', data_abertura: '2026-01-05', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Atendimento 4371189 conv 40, 30/12/2025 não aparece na esteira de conta, essa conta precisa passar na auditoria de enfermagem.', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Convênio 40', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '157472', numChamado: '52457', data_abertura: '2026-01-05', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'abrir a remessa 157472 conv.12 (deu erro para retirar as contas)', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Convênio 12', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '157989', numChamado: '53538', data_abertura: '2026-01-12', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Ao tentar enviar o arquivo 157989, o sistema informa o erro de integridade.', sistema: 'SoulMV', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '55258', data_abertura: '2026-01-26', nomeSolicitante: 'Dafne Luiza', emailSolicitante: 'dafne.luiza@hospitalunimedcaruaru.com.br', criticaErro: 'Erro ao gerar xml, na aba monitoração de faturamento. Usuário: Dafne.luiza', sistema: 'SoulMV', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'Dafne Luiza', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '55482', data_abertura: '2026-01-28', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Ao tentar gerar remessa no Easy Audit, está aparecendo um erro, e não aparece a remessa no sistema, só que no Mv a remessa foi gerada.', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '55723', data_abertura: '2026-01-30', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'erro no status de sincronização easy', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '62177', data_abertura: '2026-03-16', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Divergências de valores no OPME, auditoria de enfermagem altera os materiais e não assume no Mv.', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '64133', data_abertura: '2026-04-01', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Erro ao gerar o relatório para imprimir a conta e ao fechar a conta.', sistema: 'SoulMV', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '66550', data_abertura: '2026-04-15', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Erro ao gerar relatório 10470 no unireport.', sistema: 'SoulMV', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '70475', data_abertura: '2026-05-15', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'duplicidade na esteira de conta no Easy Audit.', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '48050', data_abertura: '2025-11-20', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Remessas duplicando no Easy Audit', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '177661', numChamado: '48784', data_abertura: '2025-12-02', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Conta 177661 não assumiu a auditoria no mv', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha OPERACIONAL' },
  { codAtendimento: '', numChamado: '41194', data_abertura: '2025-10-03', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Quebra de parciais automático no sistema', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Configurações do sistema' },
  { codAtendimento: '', numChamado: '43789', data_abertura: '2025-10-21', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Duplicidade de códigos de serviço no CEMUC', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'CEMUC', usuario: 'NTI Import', observacao: 'Configurações do sistema' },
  { codAtendimento: '', numChamado: '43054', data_abertura: '2025-10-21', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Solicitação de Melhorias e Correções para a Ferramenta Easy Audit', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Solicitações de melhoria' },
  { codAtendimento: '', numChamado: '44031', data_abertura: '2025-10-23', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Restrição que impeça a utilização da mesma guia em dois atendimentos ambulatoriais distintos', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Solicitações de melhoria' },
  { codAtendimento: '', numChamado: '44378', data_abertura: '2025-10-28', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Importação de Códigos Laboratoriais (Unilab) para Conta Hospitalar', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Unilab', usuario: 'NTI Import', observacao: 'Configurações do sistema' },
  { codAtendimento: '', numChamado: '61632', data_abertura: '2026-03-01', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Limitação de cadastro de porte no SOUL MV', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha GESTÃO' },
  { codAtendimento: '', numChamado: '63948', data_abertura: '2026-03-30', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'realização de higienização da base de dados no sistema MV Hospitalar no cadastro do beneficiário', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha GESTÃO' },
  { codAtendimento: '', numChamado: '63958', data_abertura: '2026-03-30', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Atualização da tabela CASSI', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'CASSI', usuario: 'NTI Import', observacao: 'Origem: Planilha GESTÃO' },
  { codAtendimento: '', numChamado: '69617', data_abertura: '2026-05-08', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Solicitação de relatório para Jean', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Origem: Planilha GESTÃO' },
  { codAtendimento: '', numChamado: '69690', data_abertura: '2026-05-08', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Solicitação de lógica para o relatório 12590', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Esclarecimento da lógica do relatório 12590' },
  { codAtendimento: '', numChamado: '70291', data_abertura: '2026-05-13', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Insert tabelas 72 sulamerica', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'SulAmérica', usuario: 'NTI Import', observacao: 'Insert de atualização dos valores da TABELA 72 do sulamerica' },
  { codAtendimento: '', numChamado: '70421', data_abertura: '2026-05-14', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Solicitação de ajuste no relatório - 10470', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Relatório 10470 - unireport não esta trazendo alguns atendimentos' },
  { codAtendimento: '', numChamado: '70903', data_abertura: '2026-05-20', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Ajuste de todos os setores e origem para todos os usuários do faturamento', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Ajuste de setores/origens para acesso completo a contas' },
  { codAtendimento: '', numChamado: '71048', data_abertura: '2026-05-21', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Extração de relatório via banco para identificar inconsistências cadastrais nas tabelas de faturamento (PROFAT sem TUSS)', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Mapeamento de PROFATs sem vinculo TUSS' },
  { codAtendimento: '', numChamado: '71086', data_abertura: '2026-05-21', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Extração de dados via banco para mapeamento e parametrização de valores zerados ou ausentes', sistema: 'Easy Audit', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Mapeamento de itens PROFAT sem preço/vigência' },
  { codAtendimento: '', numChamado: '71420', data_abertura: '2026-05-25', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Dados como prescrição, evolução dos pacientes não aparece no PEP', sistema: 'SoulMV', status: 'Em Andamento', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Inconsistência de exibição no PEP' },
  { codAtendimento: '', numChamado: '74153', data_abertura: '2026-06-15', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Configuração do convênio 50 na empresa 5 mv - saw', sistema: 'SAW', status: 'Em Andamento', empresa: 'Empresa 5', convenio: 'Convênio 50', usuario: 'NTI Import', observacao: 'Origem: Planilha GESTÃO' },
  { codAtendimento: '', numChamado: '82.992', data_abertura: '2026-07-01', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Acréscimo de aba de observação de faturamento no Easy Audit', sistema: 'Easy Audit', status: 'Pendente', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Solicitado via ClickUp' },
  { codAtendimento: '', numChamado: '86.861', data_abertura: '2026-07-10', nomeSolicitante: 'Faturamento', emailSolicitante: 'faturamento@hospitalunimedcaruaru.com.br', criticaErro: 'Solicitação de Raspberry / Estação de Trabalho', sistema: 'Hardware', status: 'Aguardando TI', empresa: 'Hospital', convenio: 'Geral', usuario: 'NTI Import', observacao: 'Solicitado via ClickUp' }
];

// Configuração do projeto Firebase do painel (a mesma de src/firebase.js).
// Usada quando a Vercel não tem as variáveis VITE_FIREBASE_*; sem ela o painel abre sem banco e nada é salvo.
const FIREBASE_CONFIG_PADRAO = {
  apiKey: "AIzaSyCY7YrEnGARBWma4jskPEOyR-qadLDnew",
  authDomain: "painel-faturamento-a2e0c.firebaseapp.com",
  projectId: "painel-faturamento-a2e0c",
  storageBucket: "painel-faturamento-a2e0c.firebasestorage.app",
  messagingSenderId: "204243949389",
  appId: "1:204243949389:web:6eecfc644b2846d4bcc904"
};

// Inicializa o Firestore diretamente no arquivo único
let db = null;
let auth = null;
try {
  const env = import.meta?.env || {};
  const rawConfig =
    typeof __firebase_config !== 'undefined'
      ? (typeof __firebase_config === 'string' ? JSON.parse(__firebase_config) : __firebase_config)
      : {
          apiKey: env.VITE_FIREBASE_API_KEY || FIREBASE_CONFIG_PADRAO.apiKey,
          authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || FIREBASE_CONFIG_PADRAO.authDomain,
          projectId: env.VITE_FIREBASE_PROJECT_ID || FIREBASE_CONFIG_PADRAO.projectId,
          storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || FIREBASE_CONFIG_PADRAO.storageBucket,
          messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || FIREBASE_CONFIG_PADRAO.messagingSenderId,
          appId: env.VITE_FIREBASE_APP_ID || FIREBASE_CONFIG_PADRAO.appId,
        };

  if (rawConfig && rawConfig.projectId) {
    const app = getApps().length > 0 ? getApp() : initializeApp(rawConfig);
    db = getFirestore(app);
    auth = getAuth(app);
  }
} catch (err) {
  console.warn('Firebase não inicializado neste ambiente; operando em modo local/contingência:', err);
}

// Data de hoje no fuso do computador (toISOString usa UTC e, depois das 21h, gravava o dia seguinte)
const hojeLocalIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ---------- Apoio à Visão geral (Proposta B) ----------
const ABAS = [
  { id: 'inicio', label: 'Visão geral' },
  { id: 'criticas', label: 'Críticas e Erros (NTI)' },
  { id: 'sem_valor', label: 'Proced. sem valor' },
  { id: 'sem_tuss', label: 'Proced. sem TUSS' },
  { id: 'chamados', label: 'Chamados internos' },
];

const TITULOS_MODULO = {
  criticas: 'Críticas e Erros (NTI)',
  sem_valor: 'Procedimentos sem valor',
  sem_tuss: 'Procedimentos sem TUSS',
  chamados: 'Chamados internos',
};

const SUBTITULOS_MODULO = {
  criticas: 'chamados abertos no NTI',
  sem_valor: 'prazo de atendimento de 48 h',
  sem_tuss: 'prazo de atendimento de 24 h',
  chamados: 'solicitações da equipe',
};

const STATUS_CORES = {
  'Pendente': '#F59E0B',
  'Em Andamento': '#2563EB',
  'Aguardando TI': '#7C3AED',
  'Aguardando Retorno': '#EA580C',
  'Concluído': '#10B981',
  'Cancelado': '#94A3B8',
};

const STATUS_ORDEM = ['Pendente', 'Em Andamento', 'Aguardando TI', 'Aguardando Retorno', 'Concluído', 'Cancelado'];

const normStatus = (s) => {
  const v = s || 'Pendente';
  if (v === 'Aberto') return 'Pendente';
  if (v === 'Em andamento') return 'Em Andamento';
  return v;
};

const statusAtivo = (s) => !['Concluído', 'Cancelado'].includes(normStatus(s));

const normSistema = (s) => {
  const v = String(s || '').trim();
  const k = v.toLowerCase().replace(/\s+/g, '');
  if (!v) return 'Não informado';
  if (k === 'easyaudit') return 'Easy Audit';
  if (k === 'soulmv') return 'SoulMV';
  return v;
};

// Dias desde a abertura, contados no fuso do computador
const diasEmAberto = (item) => {
  const ref = String(item?.data_abertura || item?.dtSolicitacao || item?.createdAt || '').substring(0, 10);
  const m = ref.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const abertura = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((hoje - abertura) / 86400000));
};

const resumoModulo = (docs = []) => {
  const porStatus = {};
  const sistemas = {};
  let ativos = 0, somaDias = 0, comDias = 0, maisDe180 = 0, maisAntigo = null;
  docs.forEach((d) => {
    const st = normStatus(d.status);
    porStatus[st] = (porStatus[st] || 0) + 1;
    if (!statusAtivo(st)) return;
    ativos += 1;
    const sis = normSistema(d.sistema);
    sistemas[sis] = sistemas[sis] || { sistema: sis, total: 0, porStatus: {} };
    sistemas[sis].total += 1;
    sistemas[sis].porStatus[st] = (sistemas[sis].porStatus[st] || 0) + 1;
    const dias = diasEmAberto(d);
    if (dias !== null) {
      somaDias += dias; comDias += 1;
      if (dias > 180) maisDe180 += 1;
      if (!maisAntigo || dias > maisAntigo.dias) maisAntigo = { ...d, dias };
    }
  });
  return {
    total: docs.length,
    ativos,
    porStatus,
    porSistema: Object.values(sistemas).sort((a, b) => b.total - a.total),
    mediaDias: comDias ? Math.round(somaDias / comDias) : null,
    comDias,
    maisDe180,
    maisAntigo,
  };
};

const FAIXAS_TEMPO = [
  { label: 'até 90 dias', min: 0, max: 90, cor: '#9FD9BF' },
  { label: '91 a 180', min: 91, max: 180, cor: '#34B27F' },
  { label: '181 a 365', min: 181, max: 365, cor: '#0A7A55' },
  { label: 'mais de 1 ano', min: 366, max: Infinity, cor: '#064E3B' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('inicio');
  const [authReady, setAuthReady] = useState(!auth);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [items, setItems] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Modal de Conclusão / Parecer Técnico
  const [isConclusionModalOpen, setIsConclusionModalOpen] = useState(false);
  const [conclusionItem, setConclusionItem] = useState(null);
  const [conclusionForm, setConclusionForm] = useState({ 
    consideracoes: '', 
    anexoUrl: '', 
    anexoNome: '', 
    anexoTipo: '', 
    nomeSolicitante: '',
    emailSolicitante: '' 
  });
  const [conclusionFilePreview, setConclusionFilePreview] = useState(null);
  const [isSendingChat, setIsSendingChat] = useState(false);

  // Modal para Visualizar Considerações/Parecer Salvo
  const [viewParecerModal, setViewParecerModal] = useState(null);

  // Modal para Visualizar Anexo
  const [viewAnexo, setViewAnexo] = useState(null);

  // Sistema de Notificação
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const previousTotalRef = useRef({});

  // Controle de Histórico Dinâmico
  const [showHistory, setShowHistory] = useState(false);

  // Paginação e Ordenação
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [sortConfig, setSortConfig] = useState({ key: 'data_abertura', direction: 'desc' });

  // Estatísticas Globais do Dashboard
  const [dashStats, setDashStats] = useState({
    criticas: { total: 0, pendente: 0, andamento: 0, aguardandoTi: 0, concluido: 0 },
    sem_valor: { total: 0, pendente: 0, andamento: 0, concluido: 0, slaEstourado: 0 },
    sem_tuss: { total: 0, pendente: 0, andamento: 0, concluido: 0, slaEstourado: 0 },
    chamados: { total: 0, pendente: 0, andamento: 0, concluido: 0, altaPrioridade: 0 }
  });

  // Registros completos por módulo (alimentam os gráficos da Visão geral)
  const [colDocs, setColDocs] = useState({ criticas: [], sem_valor: [], sem_tuss: [], chamados: [] });
  const [filterAntigos, setFilterAntigos] = useState(false);
  const [isNovoMenuOpen, setIsNovoMenuOpen] = useState(false);
  const novoMenuRef = useRef(null);

  // Estados dos Filtros Avançados
  const [filterStatus, setFilterStatus] = useState([]);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const statusDropdownRef = useRef(null);

  const [filterProfat, setFilterProfat] = useState('');
  const [filterSistema, setFilterSistema] = useState('Todos');
  const [filterChamado, setFilterChamado] = useState('');
  const [filterDateStart, setFilterDateStart] = useState('');
  const [filterDateEnd, setFilterDateEnd] = useState('');

  // Form State
  const [formData, setFormData] = useState({});
  const [filePreview, setFilePreview] = useState(null);

  // Form Feedback State
  const [feedback, setFeedback] = useState({ nome: '', email: '', tipo: 'Sugestão de Melhoria', mensagem: '' });
  const [feedbackEnviado, setFeedbackEnviado] = useState(false);

  // Fechar o dropdown de status ao clicar fora dele
  useEffect(() => {
    function handleClickOutside(event) {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target)) {
        setIsStatusDropdownOpen(false);
      }
      if (novoMenuRef.current && !novoMenuRef.current.contains(event.target)) {
        setIsNovoMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reseta a página para 1 ao mudar de aba ou alterar filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, filterStatus, filterProfat, filterSistema, filterChamado, filterDateStart, filterDateEnd, showHistory, filterAntigos]);

  // Garante autenticação (anônima ou via token) antes de ler o Firestore
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.warn('Aviso na autenticação Firebase (tentando acesso direto):', err.code || err.message);
      } finally {
        setAuthReady(true);
      }
    };

    initAuth();
    const unsubAuth = onAuthStateChanged(auth, () => {
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  // Listener para o Dashboard Global e Notificações em Tempo Real
  useEffect(() => {
    if (!authReady) return;
    const collections = ['criticas', 'sem_valor', 'sem_tuss', 'chamados'];

    const applyLocalFallbackStats = () => {
      const importadosFormatados = CHAMADOS_NTI_INICIAIS.map((c, idx) => ({
        id: `nti-${idx}`,
        ...c,
        createdAt: c.data_abertura ? `${c.data_abertura}T00:00:00.000Z` : new Date().toISOString()
      }));
      setColDocs({ criticas: importadosFormatados, sem_valor: [], sem_tuss: [], chamados: [] });
      setDashStats({
        criticas: {
          total: importadosFormatados.length,
          pendente: importadosFormatados.filter(d => d.status === 'Pendente').length,
          andamento: importadosFormatados.filter(d => d.status === 'Em Andamento').length,
          aguardandoTi: importadosFormatados.filter(d => d.status === 'Aguardando TI').length,
          concluido: importadosFormatados.filter(d => d.status === 'Concluído').length,
        },
        sem_valor: { total: 0, pendente: 0, andamento: 0, concluido: 0, slaEstourado: 0 },
        sem_tuss: { total: 0, pendente: 0, andamento: 0, concluido: 0, slaEstourado: 0 },
        chamados: { total: 0, pendente: 0, andamento: 0, concluido: 0, altaPrioridade: 0 }
      });
    };

    if (!db || permissionDenied) {
      applyLocalFallbackStats();
      return;
    }

    const unsubscribes = collections.map(colName => {
      const q = query(collection(db, colName));
      return onSnapshot(
        q,
        (snapshot) => {
          setPermissionDenied(false);
          let docs = snapshot.docs.map(doc => doc.data());
          
          if (colName === 'criticas') {
            const importadosFormatados = CHAMADOS_NTI_INICIAIS.map((c, idx) => ({
              id: `nti-${idx}`,
              ...c,
              createdAt: c.data_abertura ? `${c.data_abertura}T00:00:00.000Z` : new Date().toISOString()
            }));
            const firebaseNumChamados = new Set(docs.map(d => d.numChamado).filter(Boolean));
            const importadosFiltrados = importadosFormatados.filter(i => !firebaseNumChamados.has(i.numChamado));
            docs = [...docs, ...importadosFiltrados];
          }

          const total = docs.length;
          const pendente = docs.filter(d => (d.status || 'Pendente') === 'Pendente' || d.status === 'Aberto').length;
          const andamento = docs.filter(d => d.status === 'Em Andamento' || d.status === 'Em andamento').length;
          const aguardandoTi = docs.filter(d => d.status === 'Aguardando TI').length;
          const concluido = docs.filter(d => d.status === 'Concluído').length;

          let slaEstourado = 0;
          if (colName === 'sem_valor') {
            slaEstourado = docs.filter(d => {
              if (d.status === 'Concluído' || !d.dtSolicitacao) return false;
              return ((new Date() - new Date(d.dtSolicitacao)) / 3600000) > 48;
            }).length;
          }
          if (colName === 'sem_tuss') {
            slaEstourado = docs.filter(d => {
              if (d.status === 'Concluído' || !d.dtSolicitacao) return false;
              return ((new Date() - new Date(d.dtSolicitacao)) / 3600000) > 24;
            }).length;
          }

          let altaPrioridade = 0;
          if (colName === 'chamados') {
            altaPrioridade = docs.filter(d => d.prioridade === 'Alta' && d.status !== 'Concluído').length;
          }

          if (previousTotalRef.current[colName] !== undefined && total > previousTotalRef.current[colName]) {
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              new Notification('🔔 Nova Demanda Registrada!', {
                body: `Novo registro inserido no módulo: ${colName.toUpperCase()}`,
                icon: '/logo-unimed.png'
              });
            }
          }
          previousTotalRef.current[colName] = total;

          setDashStats(prev => ({
            ...prev,
            [colName]: { total, pendente, andamento, aguardandoTi, concluido, slaEstourado, altaPrioridade }
          }));
          setColDocs(prev => ({ ...prev, [colName]: docs }));
        },
        (error) => {
          console.warn(`Modo offline/local ativado (${colName}):`, error.code || error.message);
          if (error.code === 'permission-denied') {
            setPermissionDenied(true);
          }
          applyLocalFallbackStats();
        }
      );
    });

    return () => unsubscribes.forEach(unsub => unsub());
  }, [authReady, permissionDenied]);

  // Listener para a Tabela Ativa
  useEffect(() => {
    if (activeTab === 'inicio' || !authReady) return;

    const loadFallbackTable = () => {
      if (activeTab === 'criticas') {
        const importadosFormatados = CHAMADOS_NTI_INICIAIS.map((c, idx) => ({
          id: `nti-${idx}`,
          ...c,
          createdAt: c.data_abertura ? `${c.data_abertura}T00:00:00.000Z` : new Date().toISOString()
        }));
        setItems(importadosFormatados);
      } else {
        setItems([]);
      }
    };

    if (!db || permissionDenied) {
      loadFallbackTable();
      return;
    }

    const q = query(collection(db, activeTab), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPermissionDenied(false);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      if (activeTab === 'criticas') {
        const importadosFormatados = CHAMADOS_NTI_INICIAIS.map((c, idx) => ({
          id: `nti-${idx}`,
          ...c,
          createdAt: c.data_abertura ? `${c.data_abertura}T00:00:00.000Z` : new Date().toISOString()
        }));

        const firebaseNumChamados = new Set(data.map(d => d.numChamado).filter(Boolean));
        const importadosFiltrados = importadosFormatados.filter(i => !firebaseNumChamados.has(i.numChamado));
        
        setItems([...data, ...importadosFiltrados]);
      } else {
        setItems(data);
      }
    }, (error) => {
      console.warn("Erro ao buscar dados do Firebase (usando base local):", error.code || error.message);
      if (error.code === 'permission-denied') {
        setPermissionDenied(true);
      }
      loadFallbackTable();
    });
    return () => unsubscribe();
  }, [activeTab, authReady, permissionDenied]);

  const toggleNotifications = async () => {
    if (typeof Notification === 'undefined') {
      alert("Seu navegador não suporta notificações na área de trabalho.");
      return;
    }
    if (Notification.permission === 'granted') {
      setNotificationsEnabled(!notificationsEnabled);
    } else if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationsEnabled(true);
      }
    }
  };

  const toggleStatusFilter = (statusValue) => {
    setFilterStatus((prev) =>
      prev.includes(statusValue)
        ? prev.filter((item) => item !== statusValue)
        : [...prev, statusValue]
    );
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        alert("O arquivo selecionado é muito grande! Por favor, selecione um arquivo de até 1 MB.");
        e.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          anexoUrl: reader.result,
          anexoNome: file.name,
          anexoTipo: file.type
        }));
        setFilePreview(file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConclusionFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        alert("O arquivo do parecer é muito grande! Por favor, selecione um arquivo de até 1 MB.");
        e.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setConclusionForm(prev => ({
          ...prev,
          anexoUrl: reader.result,
          anexoNome: file.name,
          anexoTipo: file.type
        }));
        setConclusionFilePreview(file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenAnexo = (anexo) => {
    if (!anexo || !anexo.anexoUrl) return;

    if (anexo.anexoUrl.startsWith('data:')) {
      try {
        const arr = anexo.anexoUrl.split(',');
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        const blobUrl = URL.createObjectURL(blob);
        
        if (mime.startsWith('image/')) {
          setViewAnexo({ url: blobUrl, nome: anexo.anexoNome, tipo: mime });
        } else {
          window.open(blobUrl, '_blank');
        }
      } catch (err) {
        console.error("Erro ao processar anexo:", err);
        alert("Não foi possível abrir o anexo.");
      }
    } else {
      window.open(anexo.anexoUrl, '_blank');
    }
  };

  const handleOpenNewModal = (aba = activeTab) => {
    setEditingId(null);
    setFilePreview(null);
    const dataHojeIso = hojeLocalIso();
    if (aba === 'chamados') {
      const novoCodigoChamado = `CH-${Math.floor(100000 + Math.random() * 900000)}`;
      setFormData({ codChamado: novoCodigoChamado, prioridade: 'Média', sistema: 'SoulMV', tipoChamado: 'Falha', status: 'Pendente', data_abertura: dataHojeIso, nomeSolicitante: '', emailSolicitante: '' });
    } else {
      setFormData({ status: 'Pendente', sistema: 'SoulMV', data_abertura: dataHojeIso, nomeSolicitante: '', emailSolicitante: '' });
    }
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item) => {
    setEditingId(item.id);
    setFormData({ ...item });
    setFilePreview(item.anexoNome || null);
    setIsModalOpen(true);
  };

  const handleOpenConclusionModal = (item) => {
    setConclusionItem(item);
    setConclusionForm({
      consideracoes: item.consideracoesConclusao || '',
      anexoUrl: item.anexoConclusaoUrl || '',
      anexoNome: item.anexoConclusaoNome || '',
      anexoTipo: item.anexoConclusaoTipo || '',
      nomeSolicitante: item.nomeSolicitante || item.nomeUsuario || item.usuario || '',
      emailSolicitante: item.emailSolicitante || ''
    });
    setConclusionFilePreview(item.anexoConclusaoNome || null);
    setIsConclusionModalOpen(true);
  };

  const triggerGmailWeb = (email, nome, consideracoesTexto, itemRef) => {
    if (!email) {
      alert("Por favor, preencha o e-mail do solicitante.");
      return;
    }
    const refCod = itemRef?.numChamado ? `NTI #${itemRef.numChamado}` : (itemRef?.codChamado || itemRef?.codAtendimento || 'Demandas');
    const emailSubject = `[Painel Faturamento] Solicitação Concluída (${refCod})`;
    const emailBody = `Olá ${nome || 'Solicitante'},\n\nSua solicitação foi atendida com sucesso. Favor acessar o painel para confirmar a demanda concluída.\n\nConsiderações do Faturamento:\n${consideracoesTexto || 'Demanda analisada e finalizada pelo setor.'}`;

    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    window.open(gmailUrl, '_blank');
  };

  // Disparo de Mensagem Direta Privada (DM 1:1) via Bot Oficial do Google Cloud
  const sendGoogleChatDM = async (itemRef, consideracoesTexto, nomeOverride, emailOverride) => {
    const emailTarget = (emailOverride || itemRef?.emailSolicitante || '').trim();
    const nomeTarget = (nomeOverride || itemRef?.nomeSolicitante || itemRef?.nomeUsuario || itemRef?.usuario || 'Solicitante').trim();

    if (!emailTarget) {
      alert("Por favor, preencha o e-mail do solicitante para enviar a mensagem privada.");
      return;
    }

    const refCod = itemRef?.numChamado 
      ? `NTI #${itemRef.numChamado}` 
      : (itemRef?.codChamado || itemRef?.codAtendimento || itemRef?.profat || 'Demanda Faturamento');

    setIsSendingChat(true);
    try {
      const response = await fetch('/api/send-chat-dm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailSolicitante: emailTarget,
          nomeSolicitante: nomeTarget,
          refDemanda: refCod,
          parecerTexto: consideracoesTexto
        })
      });

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await response.json() : {};

      if (response.ok) {
        alert(`✓ Mensagem privada enviada com sucesso para ${emailTarget} no Google Chat!`);
      } else {
        const errorMsg = data.details || data.error || `Erro HTTP ${response.status} (verifique se a função /api/send-chat-dm e as variáveis da Vercel estão configuradas)`;
        if (window.confirm(`Não foi possível enviar via Bot automático:\n${errorMsg}\n\nDeseja copiar a mensagem e abrir o chat direto (1:1) com ${emailTarget} manualmente?`)) {
          const msgBackup = `Olá ${nomeTarget},\n\nSua solicitação (${refCod}) foi concluída pelo Faturamento!\n\nParecer: ${consideracoesTexto || 'Demanda finalizada.'}`;
          navigator.clipboard?.writeText(msgBackup);
          window.open(`https://chat.google.com/dm/${encodeURIComponent(emailTarget)}`, '_blank');
        }
      }
    } catch (err) {
      console.error("Erro ao chamar API do Bot:", err);
      if (window.confirm("Falha de conexão com a API do Bot no servidor.\n\nDeseja copiar o parecer e abrir o chat direto (1:1) com o solicitante manualmente?")) {
        const msgBackup = `Olá ${nomeTarget},\n\nSua solicitação (${refCod}) foi concluída pelo Faturamento!\n\nParecer: ${consideracoesTexto || 'Demanda finalizada.'}`;
        navigator.clipboard?.writeText(msgBackup);
        window.open(`https://chat.google.com/dm/${encodeURIComponent(emailTarget)}`, '_blank');
      }
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleSaveConclusion = async (e) => {
    e.preventDefault();
    if (!conclusionItem) return;

    const dataConclusao = new Date().toISOString();
    const updateData = {
      status: 'Concluído',
      consideracoesConclusao: conclusionForm.consideracoes,
      anexoConclusaoUrl: conclusionForm.anexoUrl,
      anexoConclusaoNome: conclusionForm.anexoNome,
      anexoConclusaoTipo: conclusionForm.anexoTipo,
      nomeSolicitante: conclusionForm.nomeSolicitante,
      emailSolicitante: conclusionForm.emailSolicitante,
      dataConclusao: dataConclusao
    };

    try {
      if (!db) {
        setItems(prev => prev.map(i => i.id === conclusionItem.id ? { ...i, ...updateData } : i));
      } else if (String(conclusionItem.id).startsWith('nti-')) {
        // Chamado da base fixa: grava no banco na primeira alteração (a base fixa deixa de aparecer pelo nº do chamado)
        const { id, ...dadosBase } = conclusionItem;
        await addDoc(collection(db, 'criticas'), { ...dadosBase, ...updateData });
      } else {
        await updateDoc(doc(db, activeTab, conclusionItem.id), updateData);
      }

      setIsConclusionModalOpen(false);

      if (conclusionForm.emailSolicitante) {
        if (window.confirm("Demanda concluída! Deseja abrir a janela de e-mail no Gmail agora para notificar o solicitante?")) {
          triggerGmailWeb(conclusionForm.emailSolicitante, conclusionForm.nomeSolicitante, conclusionForm.consideracoes, conclusionItem);
        }
      }
    } catch (err) {
      console.error("Erro ao concluir demanda:", err);
      alert("Erro ao salvar a conclusão no banco de dados.");
    }
  };

  const handleDeleteItem = async (id) => {
    if (window.confirm("Tem certeza que deseja apagar este registro do banco de dados?")) {
      try {
        if (String(id).startsWith('nti-') || !db) {
          setItems(prev => prev.filter(item => item.id !== id));
        } else {
          await deleteDoc(doc(db, activeTab, id));
        }
      } catch (err) {
        console.error("Erro ao apagar:", err);
        alert("Erro ao excluir do banco de dados.");
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const dataCriacao = formData.data_abertura ? `${formData.data_abertura}T00:00:00.000Z` : new Date().toISOString();
      if (editingId) {
        if (!db) {
          setItems(prev => prev.map(item => item.id === editingId ? { ...formData, id: editingId } : item));
        } else if (String(editingId).startsWith('nti-')) {
          const { id, ...dadosBase } = formData;
          await addDoc(collection(db, 'criticas'), { ...dadosBase, createdAt: dadosBase.createdAt || dataCriacao });
        } else {
          const itemRef = doc(db, activeTab, editingId);
          const { id, ...dataToUpdate } = formData;
          await updateDoc(itemRef, dataToUpdate);
        }
      } else {
        const newRecord = {
          ...formData,
          status: formData.status || 'Pendente',
          data_abertura: formData.data_abertura || hojeLocalIso(),
          createdAt: dataCriacao
        };
        if (!db) {
          setItems(prev => [{ id: `local-${Date.now()}`, ...newRecord }, ...prev]);
        } else {
          await addDoc(collection(db, activeTab), newRecord);
        }
      }
      setIsModalOpen(false);
      setEditingId(null);
      setFormData({});
      setFilePreview(null);
    } catch (err) {
      console.error("Erro ao salvar:", err);
      alert("Erro ao salvar no banco de dados.");
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const targetItem = items.find(i => i.id === id);
      if (newStatus === 'Concluído') {
        handleOpenConclusionModal(targetItem);
        return;
      }

      if (!db) {
        setItems(prev => prev.map(item => item.id === id ? { ...item, status: newStatus } : item));
      } else if (String(id).startsWith('nti-')) {
        const { id: _idFixo, ...dadosBase } = targetItem;
        await addDoc(collection(db, 'criticas'), { ...dadosBase, status: newStatus });
      } else {
        await updateDoc(doc(db, activeTab, id), { status: newStatus });
      }
    } catch (err) {
      console.error("Erro ao atualizar status:", err);
      alert("Erro ao atualizar o status no banco de dados.");
    }
  };

  const handleSendFeedback = (e) => {
    e.preventDefault();
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=flavia.albuquerque@hospitalunimedcaruaru.com.br&su=${encodeURIComponent(`[Painel Faturamento] ${feedback.tipo} de ${feedback.nome}`)}&body=${encodeURIComponent(`Nome: ${feedback.nome}\nE-mail: ${feedback.email}\nTipo: ${feedback.tipo}\n\nMensagem:\n${feedback.mensagem}`)}`;
    window.open(gmailUrl, '_blank');
    setFeedbackEnviado(true);
    setTimeout(() => setFeedbackEnviado(false), 5000);
  };

  const getSLAStatus = (dateString, maxHours = 48) => {
    if (!dateString) return null;
    const requestDate = new Date(dateString);
    const now = new Date();
    const diffHours = (now - requestDate) / (1000 * 60 * 60);

    if (diffHours > maxHours) {
      return { label: `SLA Estourado (+${maxHours}h)`, color: 'bg-red-100 text-red-800 border-red-300' };
    } else if (diffHours > maxHours * 0.75) {
      return { label: `Atenção SLA (${maxHours * 0.75}h+)`, color: 'bg-yellow-100 text-yellow-800 border-yellow-300' };
    }
    return { label: 'Dentro do SLA', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      const parts = dateStr.substring(0, 10).split('-');
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
      return new Date(dateStr).toLocaleDateString('pt-BR');
    } catch {
      return dateStr;
    }
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const SortableHeader = ({ label, sortKey, className = "" }) => {
    const isSorted = sortConfig.key === sortKey;
    return (
      <th 
        onClick={() => handleSort(sortKey)} 
        className={`p-4 cursor-pointer hover:bg-slate-100 transition select-none whitespace-nowrap ${className}`}
        title={`Clique para ordenar por ${label}`}
      >
        <div className="flex items-center gap-1.5">
          <span>{label}</span>
          {isSorted ? (
            sortConfig.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-emerald-700 font-bold" /> : <ArrowDown className="w-3.5 h-3.5 text-emerald-700 font-bold" />
          ) : (
            <ArrowUpDown className="w-3 h-3 text-slate-300 hover:text-slate-500" />
          )}
        </div>
      </th>
    );
  };

  // Filtragem dos Registros
  const filteredItems = items.filter((item) => {
    const currentStatus = item.status || 'Pendente';
    const isSearching = filterProfat.trim() !== '' || filterChamado.trim() !== '' || filterDateStart !== '' || filterDateEnd !== '';

    if (!showHistory && !isSearching && filterStatus.length === 0) {
      if (currentStatus === 'Concluído' || currentStatus === 'Cancelado') {
        return false;
      }
    }

    if (filterStatus.length > 0 && !filterStatus.includes(currentStatus)) {
      return false;
    }

    if (filterProfat.trim() !== '') {
      const queryStr = filterProfat.toLowerCase();
      const profatMatch = String(item.profat || '').toLowerCase().includes(queryStr) ||
                          String(item.descricao || '').toLowerCase().includes(queryStr) ||
                          String(item.criticaErro || '').toLowerCase().includes(queryStr) ||
                          String(item.numChamado || '').toLowerCase().includes(queryStr) ||
                          String(item.codAtendimento || '').toLowerCase().includes(queryStr) ||
                          String(item.nomeSolicitante || '').toLowerCase().includes(queryStr) ||
                          String(item.usuario || '').toLowerCase().includes(queryStr);
      if (!profatMatch) return false;
    }

    if (filterChamado.trim() !== '') {
      const chamadoMatch = String(item.codChamado || '').toLowerCase().includes(filterChamado.toLowerCase()) ||
                           String(item.tituloChamado || '').toLowerCase().includes(filterChamado.toLowerCase()) ||
                           String(item.nomeSolicitante || '').toLowerCase().includes(filterChamado.toLowerCase());
      if (!chamadoMatch) return false;
    }

    // Filtro de Sistema (normaliza espaços e maiúsculas para reconhecer "Easy Audit" e "EasyAudit")
    if (filterSistema !== 'Todos') {
      const normalizeSistema = (val) => String(val || '').toLowerCase().replace(/\s+/g, '');
      if (normalizeSistema(item.sistema) !== normalizeSistema(filterSistema)) return false;
    }

    if (filterAntigos) {
      const dias = diasEmAberto(item);
      if (dias === null || dias <= 180) return false;
    }

    const itemDate = (item.data_abertura || item.createdAt || '').substring(0, 10);
    if (filterDateStart && itemDate < filterDateStart) return false;
    if (filterDateEnd && itemDate > filterDateEnd) return false;

    return true;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    let aVal = a[sortConfig.key] || '';
    let bVal = b[sortConfig.key] || '';

    if (sortConfig.key === 'data_abertura') {
      aVal = a.data_abertura || a.createdAt || '';
      bVal = b.data_abertura || b.createdAt || '';
    } else if (sortConfig.key === 'nomeSolicitante') {
      aVal = a.nomeSolicitante || a.nomeUsuario || a.usuario || '';
      bVal = b.nomeSolicitante || b.nomeUsuario || b.usuario || '';
    }

    if (typeof aVal === 'string') aVal = aVal.toLowerCase();
    if (typeof bVal === 'string') bVal = bVal.toLowerCase();

    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedItems.length / itemsPerPage) || 1;
  const paginatedItems = sortedItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const clearFilters = () => {
    setFilterStatus([]);
    setFilterProfat('');
    setFilterSistema('Todos');
    setFilterChamado('');
    setFilterDateStart('');
    setFilterDateEnd('');
    setShowHistory(false);
    setFilterAntigos(false);
    setSortConfig({ key: 'data_abertura', direction: 'desc' });
  };

  const resumos = {
    criticas: resumoModulo(colDocs.criticas),
    sem_valor: resumoModulo(colDocs.sem_valor),
    sem_tuss: resumoModulo(colDocs.sem_tuss),
    chamados: resumoModulo(colDocs.chamados),
  };
  const somaStatus = (st) => Object.values(resumos).reduce((acc, r) => acc + (r.porStatus[st] || 0), 0);
  const kpisGerais = [
    { label: 'Demandas ativas', valor: Object.values(resumos).reduce((acc, r) => acc + r.ativos, 0), sub: 'todos os módulos', cor: '#4A5A54' },
    { label: 'Pendentes', valor: somaStatus('Pendente'), sub: 'aguardando atendimento', cor: '#92400E' },
    { label: 'Em andamento', valor: somaStatus('Em Andamento'), sub: 'em tratativa técnica', cor: '#1E40AF' },
    { label: 'Aguardando TI', valor: somaStatus('Aguardando TI'), sub: 'dependem do NTI', cor: '#5B21B6' },
    { label: 'Concluídas', valor: somaStatus('Concluído'), sub: 'histórico total', cor: '#065F46' },
  ];
  const rNti = resumos.criticas;
  const maxSistema = Math.max(1, ...rNti.porSistema.map((x) => x.total));
  const faixasTempo = FAIXAS_TEMPO.map((f) => ({
    ...f,
    qtd: colDocs.criticas.filter((d) => {
      if (!statusAtivo(d.status)) return false;
      const dias = diasEmAberto(d);
      return dias !== null && dias >= f.min && dias <= f.max;
    }).length,
  }));
  const maxFaixa = Math.max(1, ...faixasTempo.map((f) => f.qtd));
  const hojeFormatado = new Date().toLocaleDateString('pt-BR');
  const resumoAtual = activeTab !== 'inicio' ? resumoModulo(items) : null;
  const slaHoras = activeTab === 'sem_valor' ? 48 : activeTab === 'sem_tuss' ? 24 : null;
  const prazoAtual = slaHoras
    ? items.filter((i) => statusAtivo(i.status)).reduce((acc, i) => {
        const sla = getSLAStatus(i.dtSolicitacao, slaHoras);
        if (!sla) acc.semData += 1;
        else if (sla.label.startsWith('SLA Estourado')) acc.estourado += 1;
        else if (sla.label.startsWith('Atenção')) acc.atencao += 1;
        else acc.dentro += 1;
        return acc;
      }, { dentro: 0, atencao: 0, estourado: 0, semData: 0 })
    : null;
  const filtroAtivosLigado = !showHistory && filterStatus.length === 0 && !filterAntigos && filterSistema === 'Todos';
  const filtroConcluidosLigado = filterStatus.length === 1 && filterStatus[0] === 'Concluído';

  const totalPendenciasGeral = dashStats.criticas.pendente + dashStats.sem_valor.pendente + dashStats.sem_tuss.pendente + dashStats.chamados.pendente;
  const totalEmAndamentoGeral = dashStats.criticas.andamento + dashStats.sem_valor.andamento + dashStats.sem_tuss.andamento + dashStats.chamados.andamento;
  const totalConcluidosGeral = dashStats.criticas.concluido + dashStats.sem_valor.concluido + dashStats.sem_tuss.concluido + dashStats.chamados.concluido;

  return (
    <div className="flex flex-col h-screen bg-[#F3F5F4] text-[#12211B] font-sans print:h-auto print:bg-white">
      {/* Cabeçalho */}
      <header className="bg-[#0A5F55] text-white flex-shrink-0">
        <div className="max-w-[1280px] mx-auto px-6 md:px-8 py-3.5 flex flex-wrap items-center gap-5">
          <img
            src="/logo-unimed.png"
            alt="Unimed Caruaru"
            className="h-9 w-auto rounded-md ring-1 ring-white/40"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <div className="flex-1 min-w-[200px]">
            <div className="font-display font-bold text-[17px] leading-tight">Gestão do Faturamento</div>
            <div className="text-xs text-[#BFE3D6]">Painel operacional e chamados internos</div>
          </div>
          <button
            onClick={toggleNotifications}
            className={`print:hidden h-10 px-3.5 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition ${
              notificationsEnabled ? 'bg-white text-[#0A5F55]' : 'bg-white/10 hover:bg-white/20 text-[#E3F4EC]'
            }`}
          >
            {notificationsEnabled ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
            {notificationsEnabled ? 'Alertas ativos' : 'Ativar alertas'}
          </button>
        </div>
      </header>

      {/* Abas dos módulos */}
      <nav aria-label="Módulos" className="bg-white border-b border-[#DDE5E1] flex-shrink-0 print:hidden">
        <div className="max-w-[1280px] mx-auto px-6 md:px-8 flex flex-wrap gap-1 text-sm font-semibold">
          {ABAS.map((aba) => (
            <button
              key={aba.id}
              onClick={() => { setActiveTab(aba.id); clearFilters(); }}
              aria-current={activeTab === aba.id ? 'page' : undefined}
              className={`px-3.5 pt-3.5 pb-3 border-b-[3px] transition ${
                activeTab === aba.id ? 'border-[#00995D] text-[#0A5F55]' : 'border-transparent text-[#4A5A54] hover:text-[#0A5F55]'
              }`}
            >
              {aba.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Conteúdo Principal */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0 print:overflow-visible">
        {!db && (
          <div className="bg-red-50 border-b border-red-300 px-6 py-2.5 text-xs text-red-900 flex items-center gap-2 flex-shrink-0">
            <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>
              <strong>Painel sem conexão com o banco de dados:</strong> o que for registrado agora não será salvo. Avise o Faturamento.
            </span>
          </div>
        )}
        {permissionDenied && (
          <div className="bg-amber-50 border-b border-amber-300 px-6 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-4 flex-shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>
                <strong>Modo Local Ativo:</strong> As regras de permissão do Firestore no Firebase Console expiraram ou bloquearam a leitura. Atualize as <em>Firestore Rules</em> no Firebase para sincronizar na nuvem.
              </span>
            </div>
            <button onClick={() => setPermissionDenied(false)} className="text-amber-800 underline font-semibold whitespace-nowrap">
              Tentar reconectar
            </button>
          </div>
        )}
        
        {/* PÁGINA PRINCIPAL */}
        {activeTab === 'inicio' ? (
          <div className="flex-1 overflow-y-auto print:overflow-visible">
          <div className="max-w-[1280px] mx-auto px-6 md:px-8 pt-7 pb-12 space-y-5">
            {/* Título */}
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex-1 min-w-[280px]">
                <h1 className="font-display font-extrabold text-[26px] tracking-tight">Visão geral das demandas</h1>
                <p className="text-sm text-[#4A5A54] mt-1">Posição de {hojeFormatado}, atualizada em tempo real</p>
              </div>
              <button
                onClick={() => window.print()}
                className="print:hidden h-11 px-4 border border-[#C9D6D0] rounded-lg bg-white hover:bg-[#F8FAF9] text-sm font-semibold flex items-center gap-2 transition"
              >
                <Download className="w-4 h-4" /> Exportar resumo em PDF
              </button>
              <div className="relative print:hidden" ref={novoMenuRef}>
                <button
                  onClick={() => setIsNovoMenuOpen((v) => !v)}
                  aria-expanded={isNovoMenuOpen}
                  className="h-11 px-[18px] rounded-lg bg-[#00995D] hover:bg-[#00804E] text-white text-sm font-semibold flex items-center gap-2 transition"
                >
                  <PlusCircle className="w-4 h-4" /> Novo registro <ChevronDown className="w-4 h-4" />
                </button>
                {isNovoMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border border-[#DDE5E1] rounded-xl shadow-xl p-1.5 z-30">
                    {ABAS.filter((a) => a.id !== 'inicio').map((a) => (
                      <button
                        key={a.id}
                        onClick={() => { setIsNovoMenuOpen(false); clearFilters(); setActiveTab(a.id); handleOpenNewModal(a.id); }}
                        className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#F3F5F4]"
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Indicadores */}
            <section aria-label="Indicadores" className="grid grid-cols-2 md:grid-cols-5 gap-px bg-[#DDE5E1] border border-[#DDE5E1] rounded-xl overflow-hidden">
              {kpisGerais.map((k) => (
                <div key={k.label} className="bg-white px-5 py-[18px] last:col-span-2 md:last:col-span-1">
                  <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: k.cor }}>{k.label}</div>
                  <div className="font-display font-extrabold text-[34px] leading-tight mt-1.5">{k.valor}</div>
                  <div className="text-xs text-[#4A5A54]">{k.sub}</div>
                </div>
              ))}
            </section>

            {/* Alerta de chamados antigos */}
            {rNti.maisDe180 > 0 && (
              <div className="flex flex-wrap items-center gap-3.5 px-[18px] py-3.5 bg-[#FFF7ED] border border-[#FDD9B5] rounded-xl">
                <Clock className="w-[22px] h-[22px] text-[#C2410C] flex-shrink-0" />
                <div className="flex-1 min-w-[280px] text-sm text-[#7C2D12]">
                  <b>{rNti.maisDe180} dos {rNti.ativos} chamados NTI ativos estão abertos há mais de 6 meses.</b>
                  {rNti.maisAntigo && (
                    <> O mais antigo{rNti.maisAntigo.numChamado ? `, nº ${rNti.maisAntigo.numChamado}` : ''} ({String(rNti.maisAntigo.criticaErro || 'sem descrição').slice(0, 70)}{String(rNti.maisAntigo.criticaErro || '').length > 70 ? '…' : ''}), está aberto há {rNti.maisAntigo.dias} dias.</>
                  )}
                </div>
                <button
                  onClick={() => { clearFilters(); setActiveTab('criticas'); setFilterAntigos(true); }}
                  className="print:hidden text-[13px] font-semibold text-[#9A3412] hover:underline"
                >
                  Ver chamados →
                </button>
              </div>
            )}

            {/* Gráficos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section aria-labelledby="graf-sistema" className="bg-white border border-[#DDE5E1] rounded-xl px-[22px] py-5 flex flex-col gap-4">
                <div>
                  <h2 id="graf-sistema" className="font-display font-bold text-base">Chamados NTI por sistema</h2>
                  <p className="text-xs text-[#4A5A54] mt-0.5">Chamados ativos de Críticas e Erros · {rNti.ativos}</p>
                </div>
                {rNti.porSistema.length === 0 ? (
                  <p className="text-sm text-[#4A5A54]">Nenhum chamado ativo.</p>
                ) : (
                  <div className="flex flex-col gap-3.5 text-[13px]">
                    {rNti.porSistema.map((sis) => {
                      const partes = STATUS_ORDEM.filter((st) => sis.porStatus[st]);
                      return (
                        <div key={sis.sistema} className="grid grid-cols-[100px_1fr_32px] gap-2.5 items-center">
                          <span className="truncate" title={sis.sistema}>{sis.sistema}</span>
                          <div
                            className="flex h-[22px] gap-0.5"
                            style={{ width: `${Math.max(4, (sis.total / maxSistema) * 100)}%` }}
                            role="img"
                            aria-label={`${sis.sistema}: ${partes.map((st) => `${sis.porStatus[st]} ${st.toLowerCase()}`).join(', ')}`}
                          >
                            {partes.map((st, idx) => (
                              <div
                                key={st}
                                title={`${st}: ${sis.porStatus[st]}`}
                                className={`${idx === 0 ? 'rounded-l' : ''} ${idx === partes.length - 1 ? 'rounded-r' : ''}`}
                                style={{ flex: `${sis.porStatus[st]} 1 0%`, background: STATUS_CORES[st] }}
                              />
                            ))}
                          </div>
                          <b className="text-right">{sis.total}</b>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="flex flex-wrap gap-4 text-xs text-[#4A5A54] mt-auto">
                  {STATUS_ORDEM.filter((st) => statusAtivo(st) && rNti.porSistema.some((x) => x.porStatus[st])).map((st) => (
                    <span key={st} className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: STATUS_CORES[st] }} />{st === 'Em Andamento' ? 'Em andamento' : st}
                    </span>
                  ))}
                </div>
              </section>

              <section aria-labelledby="graf-tempo" className="bg-white border border-[#DDE5E1] rounded-xl px-[22px] py-5 flex flex-col gap-4">
                <div>
                  <h2 id="graf-tempo" className="font-display font-bold text-base">Tempo em aberto</h2>
                  <p className="text-xs text-[#4A5A54] mt-0.5">Chamados NTI ativos por faixa de dias</p>
                </div>
                <div className="grid grid-cols-4 gap-4 items-end h-[190px] px-1.5 border-b border-[#DDE5E1]">
                  {faixasTempo.map((f) => (
                    <div key={f.label} className="flex flex-col items-center gap-1.5">
                      <b className="text-[13px]">{f.qtd}</b>
                      <div
                        className="w-full rounded-t"
                        style={{ height: `${f.qtd ? Math.max(6, (f.qtd / maxFaixa) * 158) : 2}px`, background: f.cor }}
                        role="img"
                        aria-label={`${f.label}: ${f.qtd} chamados`}
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-4 px-1.5 text-xs text-[#4A5A54] text-center">
                  {faixasTempo.map((f) => <span key={f.label}>{f.label}</span>)}
                </div>
              </section>
            </div>

            {/* Situação por módulo */}
            <section aria-labelledby="sit-modulo" className="bg-white border border-[#DDE5E1] rounded-xl overflow-hidden">
              <h2 id="sit-modulo" className="font-display font-bold text-base px-[22px] py-4 border-b border-[#DDE5E1]">Situação por módulo</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[720px]">
                  <thead>
                    <tr className="text-left text-xs text-[#4A5A54] uppercase tracking-wider bg-[#F8FAF9]">
                      <th className="px-[22px] py-2.5 font-semibold">Módulo</th>
                      <th className="px-4 py-2.5 font-semibold">Total</th>
                      <th className="px-4 py-2.5 font-semibold">Pendentes</th>
                      <th className="px-4 py-2.5 font-semibold">Em andamento</th>
                      <th className="px-4 py-2.5 font-semibold">Concluídos</th>
                      <th className="px-[22px] py-2.5 font-semibold">Prazo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {['criticas', 'sem_valor', 'sem_tuss', 'chamados'].map((mod) => {
                      const r = resumos[mod];
                      const aguardTi = r.porStatus['Aguardando TI'] || 0;
                      let prazo;
                      if (mod === 'sem_valor' || mod === 'sem_tuss') {
                        const est = dashStats[mod].slaEstourado || 0;
                        const h = mod === 'sem_valor' ? 48 : 24;
                        prazo = est > 0
                          ? <span className="px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold">{h} h · {est} estourado{est > 1 ? 's' : ''}</span>
                          : <span className="px-2.5 py-0.5 rounded-full bg-[#D1FAE5] text-[#065F46] text-xs font-semibold">{h} h · nenhum estourado</span>;
                      } else if (mod === 'chamados') {
                        const alta = dashStats.chamados.altaPrioridade || 0;
                        prazo = alta > 0
                          ? <span className="px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold">{alta} de alta prioridade</span>
                          : <span className="text-[#4A5A54]">sem alta prioridade</span>;
                      } else {
                        prazo = <span className="text-[#4A5A54]">sem prazo definido</span>;
                      }
                      return (
                        <tr key={mod} className="border-t border-[#EDF1EF]">
                          <td className="px-[22px] py-3">
                            <button onClick={() => { setActiveTab(mod); clearFilters(); }} className="font-semibold text-left hover:text-[#00804E] hover:underline">
                              {TITULOS_MODULO[mod]}
                            </button>
                          </td>
                          <td className="px-4 py-3">{r.total}</td>
                          <td className="px-4 py-3">{r.porStatus['Pendente'] || 0}</td>
                          <td className="px-4 py-3">
                            {r.porStatus['Em Andamento'] || 0}
                            {aguardTi > 0 && <span className="text-[#4A5A54]"> + {aguardTi} aguard. TI</span>}
                          </td>
                          <td className="px-4 py-3">{r.porStatus['Concluído'] || 0}</td>
                          <td className="px-[22px] py-3">{prazo}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Canal de Sugestões / Feedback */}
            <div className="bg-white rounded-xl p-6 border border-[#DDE5E1] max-w-3xl print:hidden">
              <div className="flex items-center gap-3 border-b pb-4 mb-4">
                <div className="p-3 bg-emerald-100 text-emerald-800 rounded-xl">
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Canal de Sugestões, Críticas e Elogios</h3>
                  <p className="text-xs text-slate-500">Envie suas observações diretamente para a liderança de faturamento.</p>
                </div>
              </div>

              {feedbackEnviado && (
                <div className="mb-4 p-3 bg-emerald-100 border border-emerald-300 text-emerald-800 rounded-lg text-xs font-semibold">
                  ✓ Abrindo janela de e-mail no Gmail para Flávia Albuquerque!
                </div>
              )}

              <form onSubmit={handleSendFeedback} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Seu Nome *</label>
                    <input required type="text" value={feedback.nome} onChange={(e) => setFeedback({ ...feedback, nome: e.target.value })} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Nome completo" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Seu E-mail *</label>
                    <input required type="email" value={feedback.email} onChange={(e) => setFeedback({ ...feedback, email: e.target.value })} className="w-full border p-2.5 rounded-lg text-sm" placeholder="seu.email@hospitalunimedcaruaru.com.br" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo *</label>
                    <select value={feedback.tipo} onChange={(e) => setFeedback({ ...feedback, tipo: e.target.value })} className="w-full border p-2.5 rounded-lg text-sm bg-white">
                      <option value="Sugestão de Melhoria">Sugestão de Melhoria</option>
                      <option value="Crítica">Crítica</option>
                      <option value="Elogio">Elogio</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sua Mensagem *</label>
                  <textarea required rows="3" value={feedback.mensagem} onChange={(e) => setFeedback({ ...feedback, mensagem: e.target.value })} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Escreva aqui..."></textarea>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <span className="text-xs text-slate-400">Destinatário: flavia.albuquerque@hospitalunimedcaruaru.com.br</span>
                  <button type="submit" className="bg-[#00995D] hover:bg-[#00804E] text-white font-semibold text-sm px-5 py-2.5 rounded-lg shadow flex items-center gap-2 transition">
                    <Send className="w-4 h-4" /> Enviar no Gmail
                  </button>
                </div>
              </form>
            </div>
          </div>
          </div>
        ) : (
          /* TABELAS E FILTROS */
          <>
            <div className="flex-1 overflow-y-auto print:overflow-visible">
            <div className="max-w-[1280px] mx-auto px-6 md:px-8 pt-7 pb-12 space-y-5">
              {/* Título do módulo */}
              <div className="flex flex-wrap items-end gap-4">
                <div className="flex-1 min-w-[280px]">
                  <h1 className="font-display font-extrabold text-[26px] tracking-tight">{TITULOS_MODULO[activeTab]}</h1>
                  <p className="text-sm text-[#4A5A54] mt-1">
                    {resumoAtual.total} registros · {resumoAtual.ativos} ativos · {SUBTITULOS_MODULO[activeTab]}
                  </p>
                </div>
                <button
                  onClick={() => handleOpenNewModal()}
                  className="print:hidden h-11 px-[18px] rounded-lg bg-[#00995D] hover:bg-[#00804E] text-white text-sm font-semibold flex items-center gap-2 transition"
                >
                  <PlusCircle className="w-4 h-4" /> {activeTab === 'chamados' ? 'Abrir novo chamado' : 'Novo registro'}
                </button>
              </div>

              {/* Resumo do módulo */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <section aria-label="Por status" className="bg-white border border-[#DDE5E1] rounded-xl px-5 py-[18px] flex flex-col gap-3">
                  <h2 className="font-display font-bold text-[15px]">Por status</h2>
                  {resumoAtual.total > 0 && (
                    <div className="flex h-3 rounded-full overflow-hidden gap-0.5" aria-hidden="true">
                      {STATUS_ORDEM.filter((st) => resumoAtual.porStatus[st]).map((st) => (
                        <div key={st} style={{ flex: `${resumoAtual.porStatus[st]} 1 0%`, background: STATUS_CORES[st] }} />
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
                    {STATUS_ORDEM.filter((st) => resumoAtual.porStatus[st] || ['Pendente', 'Em Andamento', 'Concluído'].includes(st)).map((st) => (
                      <div key={st} className="flex justify-between gap-2">
                        <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: STATUS_CORES[st] }} />{st === 'Em Andamento' ? 'Em andamento' : st}</span>
                        <b>{resumoAtual.porStatus[st] || 0}</b>
                      </div>
                    ))}
                  </div>
                </section>

                {prazoAtual ? (
                  <section aria-label="Prazo de atendimento" className="bg-white border border-[#DDE5E1] rounded-xl px-5 py-[18px] flex flex-col gap-2.5 text-[13px]">
                    <h2 className="font-display font-bold text-[15px]">Prazo de atendimento · {slaHoras} h</h2>
                    <div className="flex justify-between"><span>Dentro do prazo</span><b className="text-[#065F46]">{prazoAtual.dentro}</b></div>
                    <div className="flex justify-between"><span>Perto de vencer</span><b className="text-[#92400E]">{prazoAtual.atencao}</b></div>
                    <div className="flex justify-between"><span>Prazo estourado</span><b className="text-[#991B1B]">{prazoAtual.estourado}</b></div>
                    {prazoAtual.semData > 0 && <div className="flex justify-between text-[#4A5A54]"><span>Sem data de solicitação</span><b>{prazoAtual.semData}</b></div>}
                  </section>
                ) : (
                  <section aria-label="Por sistema" className="bg-white border border-[#DDE5E1] rounded-xl px-5 py-[18px] flex flex-col gap-2.5 text-[13px]">
                    <h2 className="font-display font-bold text-[15px]">Ativos por sistema</h2>
                    {resumoAtual.porSistema.length === 0 && <p className="text-[#4A5A54]">Nenhum registro ativo.</p>}
                    {resumoAtual.porSistema.slice(0, 5).map((sis) => (
                      <div key={sis.sistema} className="flex justify-between gap-2"><span className="truncate">{sis.sistema}</span><b>{sis.total}</b></div>
                    ))}
                  </section>
                )}

                <section aria-label="Tempo médio em aberto" className="bg-[#0A5F55] text-white rounded-xl px-5 py-[18px] flex flex-col gap-1.5">
                  <div className="text-xs text-[#BFE3D6] font-semibold uppercase tracking-wider">Tempo médio em aberto</div>
                  <div className="font-display font-extrabold text-[30px] leading-tight">
                    {resumoAtual.mediaDias === null ? '—' : `${resumoAtual.mediaDias} dias`}
                  </div>
                  <div className="text-xs text-[#BFE3D6]">
                    {resumoAtual.comDias ? `média dos ${resumoAtual.comDias} registros ativos` : 'sem registros ativos com data'}
                    {resumoAtual.maisDe180 > 0 && ` · ${resumoAtual.maisDe180} há mais de 6 meses`}
                  </div>
                </section>
              </div>

              {/* Filtros rápidos */}
              <div className="flex flex-wrap gap-2 print:hidden" role="group" aria-label="Filtros rápidos">
                {[
                  { label: 'Ativos', on: filtroAtivosLigado, acao: () => { setFilterStatus([]); setShowHistory(false); setFilterAntigos(false); setFilterSistema('Todos'); } },
                  ...(activeTab === 'criticas'
                    ? ['Easy Audit', 'SoulMV'].map((sis) => ({ label: sis, on: filterSistema === sis, acao: () => setFilterSistema(filterSistema === sis ? 'Todos' : sis) }))
                    : []),
                  { label: 'Mais de 6 meses', on: filterAntigos, acao: () => setFilterAntigos(!filterAntigos) },
                  { label: 'Concluídos', on: filtroConcluidosLigado, acao: () => { setFilterStatus(filtroConcluidosLigado ? [] : ['Concluído']); setFilterAntigos(false); } },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    aria-pressed={chip.on}
                    onClick={chip.acao}
                    className={`h-[34px] px-3 rounded-full border text-[13px] transition ${
                      chip.on ? 'bg-[#0A5F55] border-[#0A5F55] text-white font-semibold' : 'bg-white border-[#C9D6D0] text-[#12211B] font-medium hover:border-[#0A5F55]'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              
              {/* Filtros e Alternância para Histórico */}
              <div className="bg-white p-5 rounded-xl border border-[#DDE5E1] space-y-3 print:hidden">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-2">
                    <Filter className="w-4 h-4 text-emerald-600" /> Filtros e Busca Operacional
                  </span>
                  
                  {/* Botão para Ativar/Desativar Biblioteca de Histórico */}
                  <button
                    onClick={() => setShowHistory(!showHistory)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition ${
                      showHistory 
                        ? 'bg-amber-100 text-amber-900 border border-amber-300' 
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    {showHistory ? 'Exibindo Histórico Completo' : 'Exibir Concluídos / Histórico'}
                  </button>
                </div>

                <div className={`grid grid-cols-1 ${(activeTab === 'chamados' || activeTab === 'criticas') ? 'md:grid-cols-5' : 'md:grid-cols-4'} gap-4 pt-1`}>
                  
                  {/* DROPDOWN MÚLTIPLO DE STATUS */}
                  <div className="relative" ref={statusDropdownRef}>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Status {filterStatus.length > 0 && `(${filterStatus.length} selecionados)`}
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
                      className="w-full border p-2 rounded-lg text-sm bg-white flex items-center justify-between text-slate-700 hover:border-emerald-500 transition shadow-sm"
                    >
                      <span className="truncate text-xs font-medium">
                        {filterStatus.length === 0 
                          ? 'Todos os Status Ativos' 
                          : `${filterStatus.length} selecionado(s)`}
                      </span>
                      <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    </button>

                    {isStatusDropdownOpen && (
                      <div className="absolute z-30 mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-3 space-y-2 text-xs">
                        <div className="flex justify-between items-center border-b pb-2 font-semibold text-slate-700">
                          <span>Filtrar por Status:</span>
                          {filterStatus.length > 0 && (
                            <button 
                              type="button" 
                              onClick={() => setFilterStatus([])} 
                              className="text-emerald-700 hover:underline text-[11px] font-bold"
                            >
                              Limpar Seleção
                            </button>
                          )}
                        </div>
                        <div className="space-y-1.5 max-h-56 overflow-y-auto">
                          {STATUS_OPTIONS.map((opt) => (
                            <label 
                              key={opt.value} 
                              className="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer text-slate-700 font-medium select-none"
                            >
                              <input 
                                type="checkbox" 
                                checked={filterStatus.includes(opt.value)} 
                                onChange={() => toggleStatusFilter(opt.value)}
                                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                              />
                              <span>{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {activeTab === 'chamados' ? (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Cód. Chamado / Título / Solicitante</label>
                        <input type="text" placeholder="Ex: CH-849201 ou Nome" value={filterChamado} onChange={(e) => setFilterChamado(e.target.value)} className="w-full border p-2 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Sistema</label>
                        <select value={filterSistema} onChange={(e) => setFilterSistema(e.target.value)} className="w-full border p-2 rounded-lg text-sm bg-white">
                          <option value="Todos">Todos os Sistemas</option>
                          <option value="SoulMV">SoulMV</option>
                          <option value="Easy Audit">Easy Audit</option>
                          <option value="SAW">SAW</option>
                        </select>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Buscar por Atendimento / Nº NTI / Solicitante</label>
                        <div className="relative">
                          <input type="text" placeholder="Digite Nº, procedimento ou solicitante..." value={filterProfat} onChange={(e) => setFilterProfat(e.target.value)} className="w-full border p-2 pr-8 rounded-lg text-sm" />
                          <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5" />
                        </div>
                      </div>

                      {activeTab === 'criticas' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Sistema</label>
                          <select value={filterSistema} onChange={(e) => setFilterSistema(e.target.value)} className="w-full border p-2 rounded-lg text-sm bg-white">
                            <option value="Todos">Todos os Sistemas</option>
                            <option value="SoulMV">SoulMV</option>
                            <option value="Easy Audit">Easy Audit</option>
                            <option value="SAW">SAW</option>
                            <option value="Hardware">Hardware</option>
                          </select>
                        </div>
                      )}
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Data Inicial</label>
                    <input type="date" value={filterDateStart} onChange={(e) => setFilterDateStart(e.target.value)} className="w-full border p-2 rounded-lg text-sm" />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Data Final</label>
                    <input type="date" value={filterDateEnd} onChange={(e) => setFilterDateEnd(e.target.value)} className="w-full border p-2 rounded-lg text-sm" />
                  </div>
                </div>
              </div>

              {/* Tabela de Dados */}
              <div className="bg-white rounded-xl border border-[#DDE5E1] overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600 min-w-[1450px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
                    <tr>
                      <SortableHeader label="Status" sortKey="status" className="min-w-[180px]" />
                      {activeTab === 'chamados' ? (
                        <>
                          <SortableHeader label="Código / Título" sortKey="tituloChamado" className="min-w-[220px]" />
                          <SortableHeader label="Solicitante / E-mail" sortKey="nomeSolicitante" className="min-w-[200px]" />
                          <SortableHeader label="Sistema / Tipo" sortKey="sistema" className="min-w-[140px]" />
                          <th className="p-4 whitespace-nowrap min-w-[140px]">Contato</th>
                          <SortableHeader label="Prioridade" sortKey="prioridade" className="min-w-[120px]" />
                          <SortableHeader label="Data de Abertura" sortKey="data_abertura" className="min-w-[140px]" />
                          <th className="p-4 text-center whitespace-nowrap min-w-[110px]">Anexo</th>
                        </>
                      ) : (
                        <>
                          <SortableHeader label="Atendimento / Nº NTI" sortKey="numChamado" className="min-w-[140px]" />
                          {activeTab === 'criticas' && (
                            <>
                              <SortableHeader label="Crítica / Erro Apresentado" sortKey="criticaErro" className="min-w-[280px]" />
                              <SortableHeader label="Data de Abertura" sortKey="data_abertura" className="min-w-[130px]" />
                              <SortableHeader label="Sistema" sortKey="sistema" className="min-w-[120px]" />
                              <SortableHeader label="Empresa / Convênio" sortKey="empresa" className="min-w-[150px]" />
                            </>
                          )}
                          {activeTab === 'sem_valor' && (
                            <>
                              <SortableHeader label="Profat / Descrição" sortKey="descricao" className="min-w-[280px]" />
                              <SortableHeader label="Tabela" sortKey="tabela" className="min-w-[100px]" />
                              <SortableHeader label="Data de Abertura" sortKey="data_abertura" className="min-w-[130px]" />
                              <th className="p-4 whitespace-nowrap min-w-[150px]">Alerta SLA (48h)</th>
                              <SortableHeader label="Empresa / Convênio" sortKey="empresa" className="min-w-[150px]" />
                              <th className="p-4 whitespace-nowrap min-w-[120px]">Dt da Conta</th>
                            </>
                          )}
                          {activeTab === 'sem_tuss' && (
                            <>
                              <SortableHeader label="Profat / Descrição" sortKey="descricao" className="min-w-[280px]" />
                              <SortableHeader label="TUSS / Tabela XML" sortKey="tuss" className="min-w-[160px]" />
                              <SortableHeader label="Data de Abertura" sortKey="data_abertura" className="min-w-[130px]" />
                              <th className="p-4 whitespace-nowrap min-w-[150px]">Alerta SLA (24h)</th>
                              <th className="p-4 text-center whitespace-nowrap min-w-[130px]">Foto Mat./Med.</th>
                              <SortableHeader label="Empresa / Convênio" sortKey="empresa" className="min-w-[150px]" />
                            </>
                          )}
                          <SortableHeader label="Solicitante / Usuário" sortKey="nomeSolicitante" className="min-w-[180px]" />
                        </>
                      )}
                      <th className="p-4 text-center whitespace-nowrap min-w-[240px]">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedItems.length === 0 ? (
                      <tr>
                        <td colSpan="11" className="p-8 text-center text-slate-400">
                          Nenhum registro encontrado para os filtros selecionados.
                        </td>
                      </tr>
                    ) : (
                      paginatedItems.map((item) => {
                        const sla48 = activeTab === 'sem_valor' ? getSLAStatus(item.dtSolicitacao, 48) : null;
                        const sla24 = activeTab === 'sem_tuss' ? getSLAStatus(item.dtSolicitacao, 24) : null;
                        const dataExibicao = item.data_abertura || item.dtSolicitacao || item.createdAt;

                        return (
                          <tr key={item.id} className={`hover:bg-slate-50 transition ${item.status === 'Concluído' ? 'bg-slate-50/50' : ''}`}>
                            <td className="p-4 whitespace-nowrap">
                              <select
                                value={item.status || 'Pendente'}
                                onChange={(e) => handleStatusChange(item.id, e.target.value)}
                                className={`text-xs font-semibold px-2.5 py-1 rounded-full border shadow-sm outline-none cursor-pointer ${
                                  item.status === 'Concluído' ? 'bg-slate-100 text-slate-600 border-slate-300' :
                                  item.status === 'Em Andamento' || item.status === 'Em andamento' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                  item.status === 'Aguardando TI' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                  item.status === 'Aguardando Retorno' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                  item.status === 'Cancelado' ? 'bg-red-50 text-red-700 border-red-200' :
                                  'bg-amber-50 text-amber-800 border-amber-300'
                                }`}
                              >
                                <option value="Pendente">🟡 Pendente / Aberto</option>
                                <option value="Em Andamento">🔵 Em Andamento</option>
                                <option value="Aguardando TI">🟣 Aguardando TI</option>
                                <option value="Aguardando Retorno">🟠 Aguardando Retorno do Usuário</option>
                                <option value="Concluído">🟢 Concluído</option>
                                <option value="Cancelado">⚪ Cancelado</option>
                              </select>
                            </td>

                            {activeTab === 'chamados' ? (
                              <>
                                <td className="p-4">
                                  <div className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded w-max mb-1 border border-emerald-200 whitespace-nowrap">
                                    {item.codChamado}
                                  </div>
                                  <div className="font-semibold text-slate-800 text-sm">{item.tituloChamado}</div>
                                </td>
                                <td className="p-4">
                                  <div className="font-medium text-slate-800">{item.nomeSolicitante || item.nomeUsuario || 'Não informado'}</div>
                                  <div className="text-xs text-slate-500">{item.emailSolicitante || item.setor || '-'}</div>
                                </td>
                                <td className="p-4 whitespace-nowrap">
                                  <span className="font-medium text-slate-700">{item.sistema}</span>
                                  <span className="text-xs text-slate-500 block">({item.tipoChamado})</span>
                                </td>
                                <td className="p-4 text-xs text-slate-600 whitespace-nowrap">
                                  <div>Chat: {item.chat || '-'}</div>
                                  <div>Ramal: {item.ramal || '-'}</div>
                                </td>
                                <td className="p-4 whitespace-nowrap">
                                  <span className={`px-2 py-1 text-xs rounded font-bold ${
                                    item.prioridade === 'Alta' ? 'bg-red-100 text-red-700' :
                                    item.prioridade === 'Média' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                                  }`}>
                                    {item.prioridade || 'Normal'}
                                  </span>
                                </td>
                                <td className="p-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                                  {formatDate(dataExibicao)}
                                      {statusAtivo(item.status) && diasEmAberto(item) !== null && (
                                        <span className={`block text-[11px] font-semibold mt-0.5 ${diasEmAberto(item) > 180 ? 'text-red-700' : 'text-[#4A5A54]'}`}>há {diasEmAberto(item)} dias</span>
                                      )}
                                </td>
                                <td className="p-4 text-center whitespace-nowrap">
                                  {item.anexoUrl ? (
                                    <button 
                                      onClick={() => handleOpenAnexo(item)}
                                      className="inline-flex items-center gap-1 text-xs text-emerald-800 hover:bg-emerald-100 bg-emerald-50 p-1.5 rounded border border-emerald-300 font-semibold transition"
                                      title={item.anexoNome}
                                    >
                                      <Paperclip className="w-3.5 h-3.5 text-emerald-600" /> Ver Anexo
                                    </button>
                                  ) : (
                                    <span className="text-xs text-slate-400">-</span>
                                  )}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="p-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                                  <div>Atend: {item.codAtendimento || '-'}</div>
                                  {item.numChamado && (
                                    <div className="text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 mt-1 w-max font-bold">
                                      NTI: #{item.numChamado}
                                    </div>
                                  )}
                                </td>

                                {activeTab === 'criticas' && (
                                  <>
                                    <td className="p-4 font-medium text-slate-800 leading-relaxed">{item.criticaErro}</td>
                                    <td className="p-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                                      {formatDate(dataExibicao)}
                                      {statusAtivo(item.status) && diasEmAberto(item) !== null && (
                                        <span className={`block text-[11px] font-semibold mt-0.5 ${diasEmAberto(item) > 180 ? 'text-red-700' : 'text-[#4A5A54]'}`}>há {diasEmAberto(item)} dias</span>
                                      )}
                                    </td>
                                    <td className="p-4 whitespace-nowrap">{item.sistema || 'SoulMV'}</td>
                                    <td className="p-4 whitespace-nowrap">{item.empresa || '-'} / {item.convenio || '-'}</td>
                                  </>
                                )}

                                {activeTab === 'sem_valor' && (
                                  <>
                                    <td className="p-4 font-medium text-slate-800 leading-relaxed">{item.profat} - {item.descricao}</td>
                                    <td className="p-4 text-xs font-semibold text-slate-700 whitespace-nowrap">{item.tabela || '-'}</td>
                                    <td className="p-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                                      {formatDate(dataExibicao)}
                                      {statusAtivo(item.status) && diasEmAberto(item) !== null && (
                                        <span className={`block text-[11px] font-semibold mt-0.5 ${diasEmAberto(item) > 180 ? 'text-red-700' : 'text-[#4A5A54]'}`}>há {diasEmAberto(item)} dias</span>
                                      )}
                                    </td>
                                    <td className="p-4 whitespace-nowrap">
                                      {sla48 && (
                                        <span className={`px-2.5 py-1 text-xs rounded-md font-semibold border inline-block whitespace-nowrap ${sla48.color}`}>
                                          {sla48.label}
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-4 whitespace-nowrap">{item.empresa} / {item.convenio}</td>
                                    <td className="p-4 whitespace-nowrap">{item.dtConta}</td>
                                  </>
                                )}

                                {activeTab === 'sem_tuss' && (
                                  <>
                                    <td className="p-4 font-medium text-slate-800 leading-relaxed">{item.profat} - {item.descricao}</td>
                                    <td className="p-4 whitespace-nowrap">{item.tuss || 'Sem TUSS'} ({item.tabelaXml || '-'})</td>
                                    <td className="p-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                                      {formatDate(dataExibicao)}
                                      {statusAtivo(item.status) && diasEmAberto(item) !== null && (
                                        <span className={`block text-[11px] font-semibold mt-0.5 ${diasEmAberto(item) > 180 ? 'text-red-700' : 'text-[#4A5A54]'}`}>há {diasEmAberto(item)} dias</span>
                                      )}
                                    </td>
                                    <td className="p-4 whitespace-nowrap">
                                      {sla24 && (
                                        <span className={`px-2.5 py-1 text-xs rounded-md font-semibold border inline-block whitespace-nowrap ${sla24.color}`}>
                                          {sla24.label}
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-4 text-center whitespace-nowrap">
                                      {item.anexoUrl ? (
                                        <button 
                                          onClick={() => handleOpenAnexo(item)}
                                          className="inline-flex items-center gap-1 text-xs text-blue-800 hover:bg-blue-100 bg-blue-50 p-1.5 rounded border border-blue-300 font-semibold transition"
                                          title={item.anexoNome}
                                        >
                                          <ImageIcon className="w-3.5 h-3.5 text-blue-600" /> Ver Foto Mat/Med
                                        </button>
                                      ) : (
                                        <span className="text-xs text-slate-400">-</span>
                                      )}
                                    </td>
                                    <td className="p-4 whitespace-nowrap">{item.empresa} / {item.convenio}</td>
                                  </>
                                )}

                                {/* COLUNA CORRIGIDA: Exibe Nome do Solicitante e E-mail */}
                                <td className="p-4 whitespace-nowrap">
                                  <div className="font-semibold text-slate-800 text-xs">
                                    {item.nomeSolicitante || item.usuario || 'Não informado'}
                                  </div>
                                  {item.emailSolicitante && (
                                    <div className="text-[11px] text-slate-500">
                                      {item.emailSolicitante}
                                    </div>
                                  )}
                                </td>
                              </>
                            )}

                            <td className="p-4 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-2">
                                
                                {item.status !== 'Concluído' ? (
                                  <button
                                    onClick={() => handleOpenConclusionModal(item)}
                                    className="flex items-center gap-1 text-xs text-emerald-800 hover:text-emerald-950 font-bold bg-emerald-100 hover:bg-emerald-200 px-2.5 py-1.5 rounded transition shadow-sm border border-emerald-300"
                                    title="Concluir Demanda e Inserir Parecer"
                                  >
                                    <CheckSquare className="w-3.5 h-3.5 text-emerald-700" /> Concluir Demanda
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => setViewParecerModal(item)}
                                    className="flex items-center gap-1 text-xs text-slate-700 hover:text-slate-900 font-bold bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded transition shadow-sm border border-slate-300"
                                    title="Ver Parecer da Resolução"
                                  >
                                    <FileText className="w-3.5 h-3.5 text-slate-600" /> Ver Parecer
                                  </button>
                                )}

                                <button 
                                  onClick={() => handleOpenEditModal(item)}
                                  className="flex items-center gap-1 text-xs text-amber-700 hover:text-amber-900 font-medium bg-amber-50 hover:bg-amber-100 px-2 py-1.5 rounded transition shadow-sm border border-amber-200"
                                >
                                  <Edit3 className="w-3.5 h-3.5" /> Editar
                                </button>
                                <button 
                                  onClick={() => handleDeleteItem(item.id)}
                                  className="flex items-center gap-1 text-xs text-red-700 hover:text-red-900 font-medium bg-red-50 hover:bg-red-100 px-2 py-1.5 rounded transition shadow-sm border border-red-200"
                                  title="Excluir Registro"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Excluir
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>

                {/* Barra de Paginação */}
                {sortedItems.length > 0 && (
                  <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
                    <div>
                      Mostrando <span className="font-bold text-slate-800">{((currentPage - 1) * itemsPerPage) + 1}</span> a <span className="font-bold text-slate-800">{Math.min(currentPage * itemsPerPage, sortedItems.length)}</span> de <span className="font-bold text-slate-800">{sortedItems.length}</span> registros
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 font-semibold transition shadow-sm"
                      >
                        Anterior
                      </button>

                      <div className="px-2 font-medium">
                        Página <span className="font-bold text-emerald-800">{currentPage}</span> de <span className="font-bold text-slate-800">{totalPages}</span>
                      </div>

                      <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 font-semibold transition shadow-sm"
                      >
                        Próxima
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            </div>
          </>
        )}
      </main>

      {/* JANELA DE CONCLUSÃO DA DEMANDA / PARECER TÉCNICO */}
      {isConclusionModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-emerald-100">
            <div className="px-6 py-4 bg-[#0A5F55] text-white flex justify-between items-center">
              <h3 className="font-bold text-base flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-emerald-400" /> Parecer de Conclusão da Demanda
              </h3>
              <button onClick={() => setIsConclusionModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveConclusion} className="p-6 space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-xs text-emerald-900">
                <span className="font-bold block">Registrando solução para:</span>
                <span className="font-mono text-xs">{conclusionItem?.numChamado ? `NTI #${conclusionItem.numChamado}` : (conclusionItem?.codChamado || conclusionItem?.criticaErro || 'Demanda')}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Solicitante *</label>
                  <input 
                    type="text" 
                    required 
                    value={conclusionForm.nomeSolicitante} 
                    onChange={(e) => setConclusionForm({ ...conclusionForm, nomeSolicitante: e.target.value })} 
                    className="w-full border p-2.5 rounded-lg text-sm bg-white" 
                    placeholder="Ex: Vanessa Thaís" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail do Solicitante *</label>
                  <input 
                    type="email" 
                    required 
                    value={conclusionForm.emailSolicitante} 
                    onChange={(e) => setConclusionForm({ ...conclusionForm, emailSolicitante: e.target.value })} 
                    className="w-full border p-2.5 rounded-lg text-sm bg-white" 
                    placeholder="solicitante@hospitalunimedcaruaru.com.br" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Considerações da Resolução / Parecer *</label>
                <textarea 
                  required 
                  rows="4" 
                  value={conclusionForm.consideracoes} 
                  onChange={(e) => setConclusionForm({ ...conclusionForm, consideracoes: e.target.value })} 
                  className="w-full border p-2.5 rounded-lg text-sm" 
                  placeholder="Descreva o que foi corrigido, ajustado ou orientado para a finalização..."
                ></textarea>
              </div>

              <div className="border border-dashed border-slate-300 p-4 rounded-xl bg-slate-50">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Anexo de Comprovação (Imagem, PDF ou Word — Max 1 MB)</label>
                <input 
                  type="file" 
                  accept="image/png, image/jpeg, application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document" 
                  onChange={handleConclusionFileChange} 
                  className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-100 file:text-emerald-800 hover:file:bg-emerald-200 cursor-pointer" 
                />
                {conclusionFilePreview && (
                  <p className="mt-2 text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <Paperclip className="w-3.5 h-3.5" /> Arquivo selecionado: {conclusionFilePreview}
                  </p>
                )}
              </div>

              <div className="p-3 bg-slate-100 rounded-xl space-y-2 border">
                <span className="text-xs font-bold text-slate-700 block">Enviar Notificação Individual de Conclusão:</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => triggerGmailWeb(conclusionForm.emailSolicitante, conclusionForm.nomeSolicitante, conclusionForm.consideracoes, conclusionItem)}
                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
                  >
                    <Mail className="w-3.5 h-3.5" /> Enviar via Gmail Web
                  </button>

                  <button
                    type="button"
                    disabled={isSendingChat}
                    onClick={() => sendGoogleChatDM(conclusionItem, conclusionForm.consideracoes, conclusionForm.nomeSolicitante, conclusionForm.emailSolicitante)}
                    className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-300" /> 
                    {isSendingChat ? 'Enviando no Chat...' : 'Enviar Mensagem Privada no Chat'}
                  </button>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t">
                <button type="button" onClick={() => setIsConclusionModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-600">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 bg-[#00995D] hover:bg-[#00804E] text-white rounded-lg text-xs font-bold shadow transition">
                  Salvar e Concluir Demanda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PARA VISUALIZAR PARECER TÉCNICO DE DEMANDA CONCLUÍDA */}
      {viewParecerModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" /> Parecer de Conclusão Salvo
              </h3>
              <button onClick={() => setViewParecerModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-slate-700">
              <div className="bg-slate-50 p-3 rounded-lg border text-xs space-y-1">
                <div><strong>Solicitante:</strong> {viewParecerModal.nomeSolicitante || viewParecerModal.usuario || 'Não informado'}</div>
                <div><strong>E-mail:</strong> {viewParecerModal.emailSolicitante || '-'}</div>
                <div><strong>Data de Conclusão:</strong> {formatDate(viewParecerModal.dataConclusao || viewParecerModal.createdAt)}</div>
              </div>

              <div>
                <span className="font-bold block text-xs text-slate-500 uppercase tracking-wide mb-1">Considerações Registradas:</span>
                <p className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-200 text-slate-800 text-xs leading-relaxed">
                  {viewParecerModal.consideracoesConclusao || 'Nenhuma consideração registrada.'}
                </p>
              </div>

              {viewParecerModal.anexoConclusaoUrl && (
                <div className="border border-slate-200 p-3 rounded-lg bg-slate-50 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 truncate max-w-[200px]">{viewParecerModal.anexoConclusaoNome}</span>
                  <button 
                    onClick={() => handleOpenAnexo({ anexoUrl: viewParecerModal.anexoConclusaoUrl, anexoNome: viewParecerModal.anexoConclusaoNome, anexoTipo: viewParecerModal.anexoConclusaoTipo })} 
                    className="px-3 py-1.5 bg-[#00995D] hover:bg-[#00804E] text-white rounded text-xs font-bold flex items-center gap-1 transition"
                  >
                    <Download className="w-3.5 h-3.5" /> Ver / Baixar
                  </button>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t flex justify-end">
              <button onClick={() => setViewParecerModal(null)} className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-600">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Visualizar Imagem do Anexo */}
      {viewAnexo && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-[#0A5F55] text-white flex justify-between items-center">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-emerald-400" /> Visualizador de Anexo: {viewAnexo.nome}
              </h3>
              <button onClick={() => setViewAnexo(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-auto flex items-center justify-center bg-slate-100 flex-1">
              <img src={viewAnexo.url} alt="Anexo Anexado" className="max-h-[65vh] object-contain rounded border border-slate-300 shadow-md" />
            </div>

            <div className="p-4 bg-white border-t flex justify-end gap-3">
              <a 
                href={viewAnexo.url} 
                download={viewAnexo.nome || 'anexo_registro'}
                className="px-4 py-2 bg-[#00995D] hover:bg-[#00804E] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Download className="w-4 h-4" /> Baixar Imagem
              </a>
              <button onClick={() => setViewAnexo(null)} className="px-4 py-2 border rounded-lg text-xs text-slate-600 font-semibold">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Formulário de Cadastro/Edição */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 bg-emerald-900 text-white flex justify-between items-center">
              <h3 className="font-bold text-lg">
                {editingId ? 'Editar Registro' : 'Novo Registro'} - {activeTab === 'chamados' ? 'Chamado Interno' : activeTab === 'criticas' ? 'Crítica e Chamado NTI' : 'Pendência'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-emerald-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* Form Chamados Internos */}
              {activeTab === 'chamados' && (
                <>
                  <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">Código do Chamado Gerado</span>
                      <h4 className="text-2xl font-mono font-extrabold text-emerald-950">{formData.codChamado}</h4>
                    </div>
                    <span className="text-xs text-emerald-800 bg-emerald-200 px-3 py-1 rounded-full font-semibold">Geração Automática</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Solicitante *</label>
                      <input required name="nomeSolicitante" value={formData.nomeSolicitante || formData.nomeUsuario || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white" placeholder="Seu nome completo" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail do Solicitante *</label>
                      <input required type="email" name="emailSolicitante" value={formData.emailSolicitante || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white" placeholder="seu.email@hospitalunimedcaruaru.com.br" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Setor *</label>
                      <input required name="setor" value={formData.setor || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white" placeholder="Ex: Faturamento, Recepção, TI" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Data de Abertura *</label>
                      <input type="date" required name="data_abertura" value={formData.data_abertura || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Título do Chamado *</label>
                    <input required name="tituloChamado" value={formData.tituloChamado || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm font-semibold text-slate-800" placeholder="Resumo da solicitação" />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Descritivo do Chamado *</label>
                    <textarea required name="descritivoChamado" value={formData.descritivoChamado || ''} onChange={handleInputChange} rows="4" className="w-full border p-2.5 rounded-lg text-sm" placeholder="Explique o problema ou solicitação..."></textarea>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Sistema *</label>
                      <select required name="sistema" value={formData.sistema || 'SoulMV'} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white">
                        <option value="SoulMV">SoulMV</option>
                        <option value="EasyAudit">EasyAudit</option>
                        <option value="SAW">SAW</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Chamado *</label>
                      <select required name="tipoChamado" value={formData.tipoChamado || 'Falha'} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white">
                        <option value="Falha">Falha</option>
                        <option value="Correção">Correção</option>
                        <option value="Dúvida">Dúvida</option>
                        <option value="Esclarecimento">Esclarecimento</option>
                        <option value="Ajuste">Ajuste</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Chat (Contato) *</label>
                      <input required name="chat" value={formData.chat || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Teams / WhatsApp" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Ramal *</label>
                      <input required name="ramal" value={formData.ramal || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Ex: 4022" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Prioridade *</label>
                      <select required name="prioridade" value={formData.prioridade || 'Média'} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white">
                        <option value="Baixa">Baixa</option>
                        <option value="Média">Média</option>
                        <option value="Alta">Alta</option>
                      </select>
                    </div>
                  </div>

                  <div className="border border-dashed border-emerald-300 p-4 rounded-xl bg-emerald-50/50">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Anexar Imagem (PNG/JPEG), PDF ou Word (Max 1 MB)</label>
                    <input type="file" accept="image/png, image/jpeg, application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={handleFileChange} className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-100 file:text-emerald-800 hover:file:bg-emerald-200 cursor-pointer" />
                    {filePreview && (
                      <p className="mt-2 text-xs text-emerald-700 font-semibold flex items-center gap-1">
                        <Paperclip className="w-3.5 h-3.5" /> Arquivo selecionado: {filePreview}
                      </p>
                    )}
                  </div>
                </>
              )}

              {/* Form Críticas e Erros (Chamados NTI) */}
              {activeTab === 'criticas' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Nº do Chamado NTI</label>
                      <input name="numChamado" value={formData.numChamado || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm font-mono font-bold text-blue-900 bg-blue-50 border-blue-200" placeholder="Ex: 47862" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Cód. Atendimento Hospitalar</label>
                      <input name="codAtendimento" value={formData.codAtendimento || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Ex: 4297364" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Crítica / Erro Apresentado *</label>
                    <input required name="criticaErro" value={formData.criticaErro || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Descrição do erro ou lote travado" />
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Sistema *</label>
                      <select name="sistema" value={formData.sistema || 'SoulMV'} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white">
                        <option value="SoulMV">SoulMV</option>
                        <option value="Easy Audit">Easy Audit</option>
                        <option value="SAW">SAW</option>
                        <option value="Hardware">Hardware / Estação</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Status da NTI *</label>
                      <select name="status" value={formData.status || 'Pendente'} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white font-semibold">
                        <option value="Pendente">🟡 Pendente / Aberto</option>
                        <option value="Em Andamento">🔵 Em Andamento</option>
                        <option value="Aguardando TI">🟣 Aguardando TI</option>
                        <option value="Aguardando Retorno">🟠 Aguardando Retorno do Usuário</option>
                        <option value="Concluído">🟢 Concluído</option>
                        <option value="Cancelado">⚪ Cancelado</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Data de Abertura *</label>
                      <input type="date" required name="data_abertura" value={formData.data_abertura || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm bg-white" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Solicitante</label>
                      <input name="nomeSolicitante" value={formData.nomeSolicitante || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Nome completo" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail do Solicitante</label>
                      <input type="email" name="emailSolicitante" value={formData.emailSolicitante || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm" placeholder="solicitante@hospitalunimedcaruaru.com.br" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Empresa</label>
                      <input name="empresa" value={formData.empresa || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Ex: Hospital" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Convênio</label>
                      <input name="convenio" value={formData.convenio || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Ex: Unimed" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Usuário Responsável *</label>
                      <input required name="usuario" value={formData.usuario || ''} onChange={handleInputChange} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Seu nome" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tratativa NTI / Observações</label>
                    <textarea name="observacao" value={formData.observacao || ''} onChange={handleInputChange} rows="3" className="w-full border p-2.5 rounded-lg text-sm" placeholder="Histórico de tratativas e retornos dados..."></textarea>
                  </div>
                </>
              )}

              {/* Form Proced. Sem Valor */}
              {activeTab === 'sem_valor' && (
                <>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Cód. Atendimento</label>
                    <input name="codAtendimento" value={formData.codAtendimento || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm bg-white" placeholder="Ex: 1234567" />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Profat</label>
                      <input required name="profat" value={formData.profat || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Descrição do Procedimento</label>
                      <input required name="descricao" value={formData.descricao || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tabela</label>
                      <input name="tabela" value={formData.tabela || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" placeholder="Ex: CBHPM / Própria" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Data da Solicitação (Para Alerta SLA 48h)</label>
                      <input type="datetime-local" required name="dtSolicitacao" value={formData.dtSolicitacao || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Nome do Solicitante *</label>
                      <input required name="nomeSolicitante" value={formData.nomeSolicitante || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" placeholder="Nome completo" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">E-mail do Solicitante *</label>
                      <input required type="email" name="emailSolicitante" value={formData.emailSolicitante || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" placeholder="solicitante@hospitalunimedcaruaru.com.br" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Dt da Conta</label>
                      <input type="date" name="dtConta" value={formData.dtConta || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Empresa</label>
                      <input name="empresa" value={formData.empresa || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Convênio</label>
                      <input name="convenio" value={formData.convenio || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Observações / Conclusão</label>
                    <textarea name="observacao" value={formData.observacao || ''} onChange={handleInputChange} rows="3" className="w-full border p-2 rounded text-sm"></textarea>
                  </div>
                </>
              )}

              {/* Form Proced. Sem TUSS */}
              {activeTab === 'sem_tuss' && (
                <>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Cód. Atendimento</label>
                    <input name="codAtendimento" value={formData.codAtendimento || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm bg-white" placeholder="Ex: 1234567" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Profat</label>
                      <input required name="profat" value={formData.profat || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Descrição do Procedimento</label>
                      <input required name="descricao" value={formData.descricao || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Data da Solicitação (Para Alerta SLA 24h)</label>
                      <input type="datetime-local" required name="dtSolicitacao" value={formData.dtSolicitacao || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tabela XML</label>
                      <input name="tabelaXml" value={formData.tabelaXml || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Nome do Solicitante *</label>
                      <input required name="nomeSolicitante" value={formData.nomeSolicitante || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" placeholder="Nome completo" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">E-mail do Solicitante *</label>
                      <input required type="email" name="emailSolicitante" value={formData.emailSolicitante || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" placeholder="solicitante@hospitalunimedcaruaru.com.br" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">TUSS</label>
                      <input name="tuss" value={formData.tuss || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Anvisa</label>
                      <input name="anvisa" value={formData.anvisa || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Empresa</label>
                      <input name="empresa" value={formData.empresa || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Convênio</label>
                      <input name="convenio" value={formData.convenio || ''} onChange={handleInputChange} className="w-full border p-2 rounded text-sm" />
                    </div>
                  </div>
                  <div className="border border-dashed border-blue-300 p-4 rounded-xl bg-blue-50/50">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Anexar Imagem do Mat./Med., PDF ou Word (Max 1 MB)</label>
                    <input type="file" accept="image/png, image/jpeg, application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={handleFileChange} className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-100 file:text-blue-800 hover:file:bg-blue-200 cursor-pointer" />
                    {filePreview && (
                      <p className="mt-2 text-xs text-blue-700 font-semibold flex items-center gap-1">
                        <Paperclip className="w-3.5 h-3.5" /> Arquivo selecionado: {filePreview}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Observações / Conclusão</label>
                    <textarea name="observacao" value={formData.observacao || ''} onChange={handleInputChange} rows="3" className="w-full border p-2 rounded text-sm"></textarea>
                  </div>
                </>
              )}

              <div className="pt-4 flex justify-end gap-3 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded-lg text-sm text-slate-600">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-[#00995D] hover:bg-[#00804E] text-white rounded-lg text-sm font-semibold">
                  {editingId ? 'Salvar Alterações' : 'Enviar Registro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
