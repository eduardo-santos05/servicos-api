import {
    buscarTodos,
    buscarPorId,
    buscarPorUsuarioId,
    buscarAtivos,
    buscarPorTipoPessoa,
    buscarPorCategoriaId,
    buscarPorCategoriaNome,
    salvar,
    atualizarPorId,
    atualizarPorUsuarioId,
    removerPorId
} from "../repositories/prestadorRepository.js";

import { buscarPorPrestadorId } from "../repositories/servicoRepository.js";
import { atualizarPorId as atualizarUsuarioPorId } from "../repositories/usuarioRepository.js";

export async function listarPrestadores() {
    return await buscarTodos();
}

export async function buscarPrestadorPorId(id) {
    const prestador = await buscarPorId(id);

    if (!prestador || !prestador.ativo || prestador.statusVerificacao !== "verificado") {
        return null;
    }

    return prestador;
}

export async function buscarPrestadorDoUsuario(usuarioId) {
    return await buscarPorUsuarioId(usuarioId);
}

export async function buscarPrestadoresAtivos() {
    return await buscarAtivos();
}

export async function buscarPrestadoresPorTipoPessoa(tipo) {
    return await buscarPorTipoPessoa(tipo);
}

export async function buscarPrestadoresPorCategoriaId(id) {
    return await buscarPorCategoriaId(id);
}

export async function buscarPrestadoresPorCategoriaNome(nome) {
    return await buscarPorCategoriaNome(nome);
}

function validarBloqueioMetricas(d) {
    if ((d.metricas && (d.metricas.mediaAvaliacoes !== undefined || d.metricas.totalAvaliacoes !== undefined || d.metricas.servicosConcluidos !== undefined)) || d["metricas.mediaAvaliacoes"] !== undefined || d["metricas.totalAvaliacoes"] !== undefined || d["metricas.servicosConcluidos"] !== undefined || d.avaliacao !== undefined || d.mediaAvaliacao !== undefined) {
        throw new Error("Não é permitido alterar métricas manualmente.");
    }
}

const camposPermitidos = ["tipoPessoa", "nomeExibicao", "razaoSocialOuNomeCompleto", "documento", "biografia", "fotoPerfilUrl", "contato", "endereco", "categorias", "especialidades", "certificacoes", "portfolio", "disponibilidade"];

export async function criarPrestador(dados) {
    validarBloqueioMetricas(dados);

    const usuarioId = dados.usuarioId;

    if (!usuarioId) {
        throw new Error("Usuário não identificado para criação do perfil");
    }

    if (await buscarPorUsuarioId(usuarioId)) {
        throw new Error("Este usuário já possui um perfil de prestador");
    }

    const novo = { usuarioId };

    camposPermitidos.forEach(c => {
        if (dados[c] !== undefined) {
            novo[c] = dados[c];
        }
    });

    const p = await salvar(novo);

    await atualizarUsuarioPorId(usuarioId, {
        $addToSet: { perfis: "prestador" },
        $set: { prestadorId: p._id }
    });

    return p;
}

export async function atualizarPrestador(id, usuarioId, dados) {
    validarBloqueioMetricas(dados);

    const atualizacao = {};

    camposPermitidos.forEach(c => {
        if (dados[c] !== undefined) {
            atualizacao[c] = dados[c];
        }
    });

    return await atualizarPorUsuarioId(id, usuarioId, { $set: atualizacao });
}

export async function calcularMediaAvaliacaoPrestador(prestadorId, session = null) {
    const prestador = await buscarPorId(prestadorId, session);

    if (!prestador) {
        throw new Error("Prestador não encontrado");
    }

    const servicos = await buscarPorPrestadorId(prestadorId, session);
    const avaliados = servicos.filter(s => s.feedback && typeof s.feedback.nota === "number");
    const total = avaliados.length;
    const media = total ? Number((avaliados.reduce((s, x) => s + x.feedback.nota, 0) / total).toFixed(2)) : 0;

    const atualizado = await atualizarPorId(prestadorId, {
        $set: {
            "metricas.mediaAvaliacoes": media,
            "metricas.totalAvaliacoes": total
        }
    }, session);

    if (!atualizado) {
        throw new Error("Não foi possível atualizar as métricas do prestador");
    }

    return atualizado;
}

export async function removerPrestador(id, usuarioId) {
    return await removerPorId(id, usuarioId);
}