import {
    buscarTodos,
    buscarPorId,
    buscarPorCategoriaId,
    buscarPorCategoriaNome,
    buscarPorTags,
    buscarPorTipo,
    buscarPorModalidadeAtendimento,
    buscarPorStatusAtendimento,
    buscarPorStatusPublicacao,
    salvar,
    adicionarFeedbackPorId,
    atualizarPorId,
    inativarPorId,
    removerPorId
} from "../repositories/servicoRepository.js";

import { buscarPorId as buscarPrestadorPorId } from "../repositories/prestadorRepository.js";
import { calcularMediaAvaliacaoPrestador } from "./prestadorService.js";
import { buscarPorId as buscarContratantePorId, buscarPorUsuarioId } from "../repositories/contratanteRepository.js";
import mongoose from "mongoose";

export async function listarServicos() {
    return await buscarTodos();
}

export async function buscarServicoPorId(id) {
    return await buscarPorId(id);
}

export async function buscarServicosPorCategoriaId(id) {
    return await buscarPorCategoriaId(id);
}

export async function buscarServicosPorCategoriaNome(nome) {
    return await buscarPorCategoriaNome(nome);
}

export async function buscarServicosPorTags(tags) {
    return await buscarPorTags(tags);
}

export async function buscarServicosPorModalidadeAtendimento(modalidade) {
    return await buscarPorModalidadeAtendimento(modalidade);
}

export async function buscarServicosPorStatusAtendimento(status) {
    return await buscarPorStatusAtendimento(status);
}

export async function buscarServicosPorStatusPublicacao(status) {
    return await buscarPorStatusPublicacao(status);
}

export async function criarServico(dados, usuarioId) {
    const contratante = await buscarPorUsuarioId(usuarioId);

    if (!contratante) {
        throw new Error("Contratante não encontrado ou inativo");
    }

    const prestador = await buscarPrestadorPorId(dados.prestadorId);

    if (!prestador) {
        throw new Error("Prestador não encontrado");
    }

    if (!prestador.ativo) {
        throw new Error("Prestador inativo não pode oferecer serviços");
    }

    if (dados.avaliacao != null || dados.feedback != null) {
        throw new Error("Não é possível criar um serviço com avaliação ou feedback");
    }

    const camposPermitidos = ["titulo", "descricao", "categoria", "tipoServico", "modalidadeAtendimento", "precificacao", "tags"];
    const novoServico = {
        contratanteId: contratante._id,
        prestadorId: prestador._id,
        statusAtendimento: "Solicitado"
    };

    camposPermitidos.forEach(campo => {
        if (dados[campo] !== undefined) {
            novoServico[campo] = dados[campo];
        }
    });

    return await salvar(novoServico);
}

export async function atualizarServico(id, dados) {
    const servicoAtual = await buscarPorId(id);

    if (!servicoAtual) {
        throw new Error("Serviço não encontrado");
    }

    if (servicoAtual.statusAtendimento === "Concluído" || servicoAtual.statusAtendimento === "Cancelado") {
        throw new Error("Serviço encerrado ou cancelado não pode ser alterado");
    }

    const camposPermitidos = ["titulo", "descricao", "categoria", "tipoServico", "modalidadeAtendimento", "precificacao", "tags"];
    const dadosAtualizados = {};

    for (const campo of camposPermitidos) {
        if (dados[campo] !== undefined) {
            dadosAtualizados[campo] = dados[campo];
        }
    }

    return await atualizarPorId(id, dadosAtualizados);
}

export async function atualizarStatusServico(id, statusAtendimento) {
    const transicoes = {
        "Solicitado": ["Aceito", "Cancelado"],
        "Aceito": ["Concluído", "Cancelado"],
        "Concluído": [],
        "Cancelado": []
    };

    const servico = await buscarPorId(id);

    if (!servico || !servico.ativo) {
        throw new Error("Serviço não encontrado");
    }

    if (!Object.prototype.hasOwnProperty.call(transicoes, statusAtendimento)) {
        throw new Error("Status de atendimento inválido");
    }

    if (!transicoes[servico.statusAtendimento]?.includes(statusAtendimento)) {
        throw new Error("Transição de status não permitida");
    }

    return await atualizarPorId(id, { $set: { statusAtendimento } });
}

export async function atualizarPublicacaoServico(id, statusPublicacao) {
    const permitidos = ["ativo", "pausado", "arquivado"];

    if (!permitidos.includes(statusPublicacao)) {
        throw new Error("Status de publicação inválido");
    }

    const servico = await buscarPorId(id);

    if (!servico || !servico.ativo) {
        throw new Error("Serviço não encontrado");
    }

    if (servico.statusPublicacao === "arquivado") {
        throw new Error("Serviço arquivado não pode ser reativado");
    }

    const prestador = await buscarPrestadorPorId(servico.prestadorId);

    if (!prestador || !prestador.ativo || prestador.statusVerificacao !== "verificado") {
        throw new Error("Somente prestadores ativos e verificados podem publicar serviços");
    }

    return await atualizarPorId(id, { $set: { statusPublicacao } });
}

export async function adicionarFeedbackServico(id, feedback) {
    const session = await mongoose.startSession();
    let servicoAtualizado;

    try {
        await session.withTransaction(async () => {
            const servicoAtual = await buscarPorId(id, session);

            if (!servicoAtual || !servicoAtual.ativo) {
                throw new Error("Serviço não encontrado");
            }

            if (servicoAtual.statusAtendimento !== "Concluído") {
                throw new Error("Só é possível avaliar um serviço concluído");
            }

            if (servicoAtual.feedback?.nota != null) {
                throw new Error("Este serviço já recebeu feedback");
            }

            const feedbackFormatado = {
                nota: feedback.nota,
                comentario: {
                    texto: feedback.comentario.texto.trim()
                },
                criadoEm: new Date()
            };

            servicoAtualizado = await adicionarFeedbackPorId(id, feedbackFormatado, session);

            if (!servicoAtualizado) {
                throw new Error("Não foi possível salvar o feedback. Verifique se o serviço já recebeu uma avaliação.");
            }

            await calcularMediaAvaliacaoPrestador(servicoAtual.prestadorId, session);
        });
    } finally {
        await session.endSession();
    }

    return servicoAtualizado;
}

export async function removerServico(id) {
    const servico = await buscarPorId(id);

    if (!servico) {
        throw new Error("Serviço não encontrado");
    }

    const possuiHistorico = servico.statusAtendimento !== "Solicitado" || servico.feedback?.nota != null;

    if (possuiHistorico) {
        const servicoInativado = await inativarPorId(id);

        if (!servicoInativado) {
            throw new Error("Não foi possível inativar o serviço");
        }

        return { servico: servicoInativado, inativado: true };
    }

    const servicoRemovido = await removerPorId(id);

    if (!servicoRemovido) {
        throw new Error("Não foi possível remover o serviço");
    }

    return { servico: servicoRemovido, inativado: false };
}