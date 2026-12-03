import {
    buscarTodos,
    buscarPorId,
    buscarPorCategoriaId,
    buscarPorCategoriaNome,
    buscarPorTags,
    buscarPorTipo,
    buscarPorModalidadeAtendimento,
    buscarPorPrestadorId,
    buscarPorStatusAtendimento,
    buscarPorStatusPublicacao,
    salvar,
    adicionarFeedbackPorId,
    atualizarPorId,
    removerPorId
} from "../repositories/servicoRepository.js"
import {
    buscarPorId as buscarPrestadorPorId,
    atualizarPorId as atualizarPrestadorPorId
} from "../repositories/prestadorRepository.js"
import { calcularMediaAvaliacaoPrestador } from "./prestadorService.js";
import { buscarPorId as buscarContratantePorId } from "../repositories/contratanteRepository.js"

export async function listarServicos() {
    return await buscarTodos()
}

export async function buscarServicoPorId(id) {
    return await buscarPorId(id)
}

export async function buscarServicosPorCategoriaId(id) {
    return await buscarPorCategoriaId(id)
}

export async function buscarServicosPorCategoriaNome(nome) {
    return await buscarPorCategoriaNome(nome)
}

export async function buscarServicosPorTags(tags) {
    return await buscarPorTags(tags)
}

export async function buscarServicosPorModalidadeAtendimento(modalidade) {
    return await buscarPorModalidadeAtendimento(modalidade)
}

export async function buscarServicosPorStatusAtendimento(status) {
    return await buscarPorStatusAtendimento(status)
}

export async function buscarServicosPorStatusPublicacao(status) {
    return await buscarPorStatusPublicacao(status)
}

export async function criarServico(dados) {
    const prestador = await buscarPrestadorPorId(dados.prestadorId)

    if (!prestador) {
        throw new Error("Prestador não encontrado")
    }

    if (!prestador.ativo) {
        throw new Error("Prestador inativo não pode oferecer serviços")
    }

    const contratante = await buscarContratantePorId(dados.contratanteId)

    if (!contratante) {
        throw new Error("Contratante não encontrado")
    }

    if (contratante && !contratante.ativo) {
        throw new Error("Contratante inativo não pode contratar")
    }

    if (dados.avaliacao != null || dados.feedback != null) {
        throw new Error("Não é possível criar um serviço com avaliação ou feedback")
    }

    dados.statusAtendimento = "Solicitado"

    return await salvar(dados)
}

export async function atualizarServico(id, dados) {
    const servicoAtual = await buscarPorId(id)

    if (!servicoAtual) {
        throw new Error("Serviço não encontrado")
    }

    if (servicoAtual.statusAtendimento === 'Concluído') {
        throw new Error("Serviço encerrado não pode mudar de status")
    }

    if (servicoAtual.statusAtendimento === 'Cancelado') {
        throw new Error("Serviço cancelado não pode mudar de status")
    }

    if (dados.avaliacao != null || dados.feedback != null) {
        throw new Error("Não é possível atualizar um serviço com avaliação ou feedback")
    }

    return await atualizarPorId(id, dados)
}

export async function adicionarFeedbackServico(id, feedback) {
    const servicoAtual = await buscarPorId(id);

    if (!servicoAtual) {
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

    const servicoAtualizado = await adicionarFeedbackPorId(id, feedbackFormatado);

    if (!servicoAtualizado) {
        throw new Error("Não foi possível salvar o feedback");
    }

    await calcularMediaAvaliacaoPrestador(servicoAtual.prestadorId);

    return servicoAtualizado;
}

export async function removerServico(id) {
    return await removerPorId(id)
}