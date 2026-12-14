import * as prestadorRepository from "../repositories/prestadorRepository.js";
import { somenteDigitos } from "../utils/formatar.js";

let cachePrestadores = null;

// GET /prestadores: a API devolve todos os prestadores ativos e indica quem está verificado (statusVerificacao)
export async function listarPrestadores() {
    cachePrestadores ??= await prestadorRepository.listar();
    return cachePrestadores;
}

export async function listarPorCategoriaNome(nome) {
    try {
        return await prestadorRepository.buscarPorCategoriaNome(nome);
    } catch (erro) {
        if (erro.status === 404) {
            return [];
        }
        throw erro;
    }
}

export async function listarPorTipoPessoa(tipoPessoa) {
    try {
        return await prestadorRepository.buscarPorTipoPessoa(tipoPessoa);
    } catch (erro) {
        if (erro.status === 404) {
            return [];
        }
        throw erro;
    }
}

export async function buscarPrestador(id) {
    return await prestadorRepository.buscarPorId(id);
}

export async function listarAvaliacoes(id) {
    return await prestadorRepository.listarAvaliacoes(id);
}

// Devolve null quando o usuário ainda não criou o perfil de prestador
export async function buscarMeuPerfil() {
    try {
        return await prestadorRepository.buscarMeuPerfil();
    } catch (erro) {
        if (erro.status === 404) {
            return null;
        }
        throw erro;
    }
}

// Mapa { _id: nomeExibicao } para identificar prestadores nas listagens
export async function mapaDeNomes() {
    const prestadores = await listarPrestadores().catch(() => []);
    return Object.fromEntries(prestadores.map(p => [p._id, p.nomeExibicao]));
}

export function filtrarPrestadores(prestadores, { texto = "", cidade = "", notaMinima = 0, categoria = "" } = {}) {
    const termo = texto.trim().toLowerCase();

    return prestadores.filter(p => {
        const categorias = (p.categorias ?? []).map(c => c.nome);
        const alvo = [p.nomeExibicao, p.biografia, ...categorias, ...(p.especialidades ?? [])].join(" ").toLowerCase();

        return (!termo || alvo.includes(termo)) && (!cidade || p.endereco?.cidade === cidade) && (!categoria || categorias.includes(categoria))
            && (p.metricas?.mediaAvaliacoes ?? 0) >= notaMinima;
    });
}

export function estaVerificado(prestador) {
    return prestador?.statusVerificacao === "verificado";
}

// Prestadores com o selo "Verificado" (usado em destaques e indicadores; não define quem recebe solicitações)
export function verificados(prestadores) {
    return prestadores.filter(estaVerificado);
}

// Prestadores que podem receber solicitações: verificados ou ainda não verificados, exceto rejeitados
export function aceitamSolicitacoes(prestadores) {
    return prestadores.filter(p => p?.statusVerificacao !== "rejeitado");
}

// Verificados aparecem primeiro, mantendo a ordem original dentro de cada grupo
export function verificadosPrimeiro(prestadores) {
    return [...prestadores].sort((a, b) => Number(estaVerificado(b)) - Number(estaVerificado(a)));
}

export function destaques(prestadores, quantidade = 4) {
    return verificados(prestadores).sort((a, b) => (b.metricas?.mediaAvaliacoes ?? 0) - (a.metricas?.mediaAvaliacoes ?? 0)).slice(0, quantidade);
}

export function listarCidades(prestadores) {
    return [...new Set(prestadores.map(p => p.endereco?.cidade).filter(Boolean))].sort();
}

export function listarCategorias(prestadores) {
    return [...new Set(prestadores.flatMap(p => (p.categorias ?? []).map(c => c.nome)).filter(Boolean))].sort();
}

// Cria (POST /prestadores) ou atualiza (PUT /prestadores/:id) o perfil profissional
export async function salvarMeuPerfil(perfilAtual, dados) {
    const corpo = { ...dados };

    if (corpo.documento !== undefined) {
        corpo.documento = somenteDigitos(corpo.documento);
    }

    if (perfilAtual?._id) {
        return await prestadorRepository.atualizar(perfilAtual._id, corpo);
    }

    return await prestadorRepository.criar(corpo);
}

export async function atualizarVerificacao(id, statusVerificacao) {
    cachePrestadores = null;
    return await prestadorRepository.atualizarVerificacao(id, statusVerificacao);
}

export async function removerPrestador(id) {
    cachePrestadores = null;
    return await prestadorRepository.remover(id);
}

export const listarCertificacoes = () => prestadorRepository.listarCertificacoes();
export const enviarDocumento = (id, certificacaoId, documento) => prestadorRepository.enviarDocumento(id, certificacaoId, documento);
export const avaliarCertificacao = (id, certificacaoId, dados) => prestadorRepository.avaliarCertificacao(id, certificacaoId, dados);

export async function buscarDocumento(id, certificacaoId) {
    return (await prestadorRepository.buscarDocumento(id, certificacaoId)).documento;
}