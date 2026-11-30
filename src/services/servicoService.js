import {
    buscarTodos,
    buscarPorId,
    buscarPorCategoriaId,
    buscarPorCategoriaNome,
    buscarPorTags,
    buscarPorTipo,
    buscarPorModalidadeAtendimento,
    buscarPorStatus,
    salvar,
    atualizarPorId,
    removerPorId
} from "../repositories/servicoRepository.js"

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

export async function buscarServicosPorStatus(status) {
    return await buscarPorStatus(status)
}

export async function criarServico(dados) {
    if (!dados.prestadorId) {
        return { statusCode: 400, mensagem: { erro: "Prestador não encontrado" } }
    }

    if (dados.contratante && !dados.contratante.ativo) {
        return { statusCode: 400, mensagem: { erro: "Contratante inativo não pode contratar" } }
    }

    dados.status = "Solicitado"

    return { statusCode: 201, dados: await salvar(dados) }
}

export async function atualizarServico(id, dados) {
    const servicoAtual = await buscarPorId(id)

    if (!servicoAtual) {
        return { statusCode: 404, mensagem: { erro: "Serviço não encontrado" } }
    }

    if (servicoAtual.status === 'Concluído') {
        return { statusCode: 400, mensagem: { erro: "Serviço encerrado não pode mudar de status" } }
    }

    if (servicoAtual.status === 'Cancelado') {
        return { statusCode: 400, mensagem: { erro: "Serviço cancelado não pode mudar de status" } }
    }

    return { statusCode: 200, dados: await atualizarPorId(id, dados) }
}

export async function removerServico(id) {
    return await removerPorId(id)
}