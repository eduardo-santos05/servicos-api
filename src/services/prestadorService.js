import mongoose from "mongoose";
import {
    buscarTodos,
    buscarPorId,
    buscarPublicoPorId,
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

import { buscarPorPrestadorId, existePorPrestadorId } from "../repositories/servicoRepository.js";
import { atualizarPorId as atualizarUsuarioPorId } from "../repositories/usuarioRepository.js";
import { normalizarContato, validarFotoPerfil } from "../utils/validarCampos.js";

export async function listarPrestadores() {
    return await buscarTodos();
}

export async function buscarPrestadorPorId(id) {
    return await buscarPublicoPorId(id);
}

export async function buscarPrestadorDoUsuario(usuarioId) {
    return await buscarPorUsuarioId(usuarioId);
}

export async function buscarPrestadoresAtivos() {
    return await buscarAtivos();
}

export async function buscarPrestadoresPorTipoPessoa(tipo) {
    if (typeof tipo !== "string" || !["PF", "PJ"].includes(tipo)) {
        throw new Error("Tipo de pessoa inválido");
    }

    return await buscarPorTipoPessoa(tipo);
}

export async function buscarPrestadoresPorCategoriaId(id) {
    if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
        throw new Error("Informe um id de categoria válido");
    }

    return await buscarPorCategoriaId(id);
}

export async function buscarPrestadoresPorCategoriaNome(nome) {
    if (typeof nome !== "string" || !nome.trim()) {
        throw new Error("Informe o nome da categoria");
    }

    return await buscarPorCategoriaNome(nome);
}

function validarBloqueioMetricas(d) {
    if ((d.metricas && (d.metricas.mediaAvaliacoes !== undefined || d.metricas.totalAvaliacoes !== undefined || d.metricas.servicosConcluidos !== undefined)) || d["metricas.mediaAvaliacoes"] !== undefined || d["metricas.totalAvaliacoes"] !== undefined || d["metricas.servicosConcluidos"] !== undefined || d.avaliacao !== undefined || d.mediaAvaliacao !== undefined) {
        throw new Error("Não é permitido alterar métricas manualmente.");
    }
}

function normalizarCamposDeContato(dados) {
    if (dados.contato !== undefined) {
        dados.contato = normalizarContato(dados.contato, true);
    }

    if (dados.fotoPerfilUrl !== undefined) {
        dados.fotoPerfilUrl = validarFotoPerfil(dados.fotoPerfilUrl);
    }
}

function validarTipoEDocumento(dados) {
    if (dados.tipoPessoa === "PF" && dados.documento !== undefined && dados.documento.length !== 11) {
        throw new Error("Pessoa física (PF) deve informar um CPF");
    }

    if (dados.tipoPessoa === "PJ" && dados.documento !== undefined && dados.documento.length !== 14) {
        throw new Error("Pessoa jurídica (PJ) deve informar um CNPJ");
    }
}

const camposPermitidos = ["tipoPessoa", "nomeExibicao", "razaoSocialOuNomeCompleto", "documento", "biografia", "fotoPerfilUrl", "contato", "endereco", "categorias", "especialidades", "certificacoes", "portfolio", "disponibilidade"];

export async function criarPrestador(dados) {
    validarBloqueioMetricas(dados);
    validarTipoEDocumento(dados);
    normalizarCamposDeContato(dados);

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
    validarTipoEDocumento(dados);
    normalizarCamposDeContato(dados);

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

const STATUS_VERIFICACAO = ["pendente", "em_analise", "verificado", "rejeitado"];

export async function atualizarVerificacaoPrestador(id, statusVerificacao) {
    if (!STATUS_VERIFICACAO.includes(statusVerificacao)) {
        throw new Error(`Status de verificação inválido. Use: ${STATUS_VERIFICACAO.join(", ")}`);
    }

    return await atualizarPorId(id, { $set: { statusVerificacao } });
}

export async function removerPrestador(id) {
    const prestador = await buscarPorId(id);

    if (!prestador) {
        return null;
    }

    if (await existePorPrestadorId(id)) {
        throw new Error("Este prestador possui serviços vinculados e não pode ser removido");
    }

    await removerPorId(id);

    await atualizarUsuarioPorId(prestador.usuarioId, {
        $pull: { perfis: "prestador" },
        $set: { prestadorId: null }
    });

    return prestador;
}