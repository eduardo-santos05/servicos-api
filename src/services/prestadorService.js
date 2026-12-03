import {
    buscarTodos,
    buscarPorId,
    buscarAtivos,
    buscarPorTipoPessoa,
    buscarPorCategoriaId,
    buscarPorCategoriaNome,
    salvar,
    atualizarPorId,
    removerPorId
} from "../repositories/prestadorRepository.js"
import { buscarPorPrestadorId } from "../repositories/servicoRepository.js";

export async function listarPrestadores() {
    return await buscarTodos()
}

export async function buscarPrestadorPorId(id) {
    return await buscarPorId(id)
}

export async function buscarPrestadoresAtivos() {
    return await buscarAtivos()
}

export async function buscarPrestadoresPorTipoPessoa(tipoPessoa) {
    return await buscarPorTipoPessoa(tipoPessoa)
}

export async function buscarPrestadoresPorCategoriaId(id) {
    return await buscarPorCategoriaId(id)
}

export async function buscarPrestadoresPorCategoriaNome(nome) {
    return await buscarPorCategoriaNome(nome)
}

function validarBloqueioMetricas(dados) {
    const enviouMetricasAninhadas =
        dados.metricas &&
        (dados.metricas.mediaAvaliacoes !== undefined ||
         dados.metricas.totalAvaliacoes !== undefined ||
         dados.metricas.servicosConcluidos !== undefined);

    const enviouMetricasDotNotation =
        dados["metricas.mediaAvaliacoes"] !== undefined ||
        dados["metricas.totalAvaliacoes"] !== undefined ||
        dados["metricas.servicosConcluidos"] !== undefined;

    if (
        enviouMetricasAninhadas ||
        enviouMetricasDotNotation ||
        dados.avaliacao !== undefined ||
        dados.mediaAvaliacao !== undefined
    ) {
        throw new Error("Não é permitido definir ou alterar métricas manualmente. Elas são calculadas automaticamente pelo sistema.");
    }
}

export async function criarPrestador(dados) {
    validarBloqueioMetricas(dados);
    return await salvar(dados);
}

export async function atualizarPrestador(id, dados) {
    validarBloqueioMetricas(dados);
    return await atualizarPorId(id, dados);
}

export async function calcularMediaAvaliacaoPrestador(prestadorId) {
    const prestador = await buscarPrestadorPorId(prestadorId);

    if (!prestador) {
        throw new Error("Prestador não encontrado");
    }

    const servicos = await buscarPorPrestadorId(prestadorId);

    const servicosComFeedback = servicos.filter(
        (servico) =>
            servico.feedback &&
            typeof servico.feedback.nota === "number"
    );

    const totalAvaliacoes = servicosComFeedback.length;

    const somaNotas = servicosComFeedback.reduce(
        (acumulador, servico) => acumulador + servico.feedback.nota,
        0
    );

    const mediaAvaliacoes = totalAvaliacoes > 0
        ? Number((somaNotas / totalAvaliacoes).toFixed(2))
        : 0;

    const prestadorAtualizado = await atualizarPorId(prestadorId, {
        $set: {
            "metricas.mediaAvaliacoes": mediaAvaliacoes,
            "metricas.totalAvaliacoes": totalAvaliacoes
        }
    });

    if (!prestadorAtualizado) {
        throw new Error("Não foi possível atualizar as métricas do prestador");
    }

    return prestadorAtualizado;
}

export async function removerPrestador(id) {
    return await removerPorId(id)
}