import { CONFIG } from "../config/api.js";
import * as servicoRepository from "../repositories/servicoRepository.js";

// Mesmas transições aplicadas pelo back end em PUT /servicos/:id/status
export const TRANSICOES_POR_PAPEL = {
    prestador: {
        "Solicitado": ["Aceito", "Cancelado"],
        "Aceito": ["Em andamento", "Cancelado"],
        "Em andamento": ["Concluído"]
    },
    contratante: {
        "Solicitado": ["Cancelado"],
        "Aceito": ["Cancelado"]
    }
};

export function transicoesPermitidas(servico, papel) {
    return TRANSICOES_POR_PAPEL[papel]?.[servico.statusAtendimento] ?? [];
}

// Com a API real as listas vêm de GET /meus-servicos/contratante e /meus-servicos/prestador.
// No modo demonstração guardamos no navegador os serviços devolvidos pelas rotas de escrita.
const CHAVE_CONHECIDOS = "servicosConhecidos";

function lerConhecidos() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_CONHECIDOS)) ?? {};
    } catch {
        return {};
    }
}

function lembrar(servico) {
    if (servico?._id) {
        const conhecidos = lerConhecidos();
        conhecidos[servico._id] = servico;
        localStorage.setItem(CHAVE_CONHECIDOS, JSON.stringify(conhecidos));
    }

    return servico;
}

function esquecer(id) {
    const conhecidos = lerConhecidos();
    delete conhecidos[id];
    localStorage.setItem(CHAVE_CONHECIDOS, JSON.stringify(conhecidos));
}

async function listaOuVazio(consulta) {
    try {
        return await consulta();
    } catch (erro) {
        if (erro.status === 404) {
            return [];
        }
        throw erro;
    }
}

export async function listarServicos() {
    return await servicoRepository.listar();
}

async function listarComConhecidos() {
    const publicados = await listarServicos().catch(() => []);
    const mapa = { ...lerConhecidos() };

    publicados.forEach(s => { mapa[s._id] = s; });

    return Object.values(mapa).filter(s => s.ativo !== false).sort((a, b) => new Date(b.criadoEm ?? 0) - new Date(a.criadoEm ?? 0));
}

const maisRecentesPrimeiro = (servicos) => [...servicos].sort((a, b) => new Date(b.criadoEm ?? 0) - new Date(a.criadoEm ?? 0));

export async function listarDoContratante(contratanteId) {
    if (!contratanteId) {
        return [];
    }

    if (!CONFIG.MODO_DEMO) {
        return maisRecentesPrimeiro(await listaOuVazio(() => servicoRepository.listarMeusComoContratante()));
    }

    return (await listarComConhecidos()).filter(s => String(s.contratanteId) === String(contratanteId));
}

export async function listarDoPrestador(prestadorId) {
    if (!prestadorId) {
        return [];
    }

    if (!CONFIG.MODO_DEMO) {
        return maisRecentesPrimeiro(await listaOuVazio(() => servicoRepository.listarMeusComoPrestador()));
    }

    return (await listarComConhecidos()).filter(s => String(s.prestadorId) === String(prestadorId));
}

export async function buscarServico(id) {
    try {
        return lembrar(await servicoRepository.buscarPorId(id));
    } catch (erro) {
        if (erro.status !== 404) {
            throw erro;
        }

        // Serviço ainda não publicado: quem participa dele consulta por GET /meus-servicos/:id
        if (!CONFIG.MODO_DEMO && localStorage.getItem(CONFIG.CHAVE_TOKEN)) {
            return lembrar(await servicoRepository.buscarMeu(id));
        }

        const conhecido = lerConhecidos()[id];

        if (conhecido) {
            return conhecido;
        }
        throw erro;
    }
}

export async function listarPorStatusPublicacao(statusPublicacao) {
    return await listaOuVazio(() => servicoRepository.buscarPorStatusPublicacao(statusPublicacao));
}

export async function listarPorCategoriaNome(nome) {
    return await listaOuVazio(() => servicoRepository.buscarPorCategoriaNome(nome));
}

export async function solicitarServico(dados) {
    return lembrar(await servicoRepository.criar(dados));
}

// Serviço cadastrado pelo próprio prestador (catálogo): não tem contratante nem atendimento
export function ehDoCatalogo(servico) {
    return !servico?.contratanteId;
}

// Somente os serviços solicitados por contratantes (com atendimento)
export function somenteAtendimentos(servicos) {
    return servicos.filter(s => !ehDoCatalogo(s));
}

// POST /servicos feito pelo prestador: cadastra um serviço no próprio catálogo (começa como rascunho)
export async function cadastrarServico(dados) {
    return lembrar(await servicoRepository.criar(dados));
}

// Serviços do catálogo de um prestador que estão publicados (GET /servicos)
export async function listarCatalogoPublicado(prestadorId, publicados) {
    const servicos = publicados ?? await listarServicos().catch(() => []);
    return servicos.filter(s => String(s.prestadorId) === String(prestadorId) && ehDoCatalogo(s));
}

export async function atualizarServico(id, dados) {
    return await servicoRepository.atualizar(id, dados);
}

export async function atualizarStatus(id, statusAtendimento) {
    return lembrar(await servicoRepository.atualizarStatus(id, statusAtendimento));
}

export async function atualizarPublicacao(id, statusPublicacao) {
    return lembrar(await servicoRepository.atualizarPublicacao(id, statusPublicacao));
}

// PUT /servicos/:id/feedback  ->  { nota, comentario: { texto } }
export async function avaliarServico(id, nota, texto) {
    return lembrar(await servicoRepository.adicionarFeedback(id, { nota, comentario: { texto } }));
}

export async function editarAvaliacao(id, nota, texto) {
    return lembrar(await servicoRepository.editarFeedback(id, { nota, comentario: { texto } }));
}

export async function buscarAvaliacao(id) {
    return await servicoRepository.buscarFeedback(id);
}

export async function ocultarComentario(id, motivo) {
    return await servicoRepository.ocultarComentario(id, motivo);
}

export async function removerServico(id) {
    const resposta = await servicoRepository.remover(id);
    esquecer(id);
    return resposta;
}

export function avaliados(servicos) {
    return servicos.filter(s => typeof s.feedback?.nota === "number");
}

export function contarPorStatus(servicos) {
    const total = { "Solicitado": 0, "Aceito": 0, "Concluído": 0, "Cancelado": 0 };

    servicos.forEach(s => {
        if (total[s.statusAtendimento] !== undefined) {
            total[s.statusAtendimento]++;
        }
    });

    return total;
}

export function resumoAvaliacoes(servicos) {
    const lista = avaliados(servicos);
    const distribuicao = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    lista.forEach(s => { distribuicao[Math.round(s.feedback.nota)]++; });

    const total = lista.length;
    const media = total ? lista.reduce((soma, s) => soma + s.feedback.nota, 0) / total : 0;

    return { total, media, distribuicao, lista };
}
