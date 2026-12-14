import {
    buscarTodos,
    buscarPorId,
    buscarPorCategoriaId,
    buscarPorCategoriaNome,
    buscarPorTags,
    buscarPorTipo,
    buscarPorModalidadeAtendimento,
    buscarPorStatusPublicacao,
    salvar,
    adicionarFeedbackPorId,
    atualizarFeedbackSe,
    atualizarPorId,
    atualizarStatusSe,
    inativarPorId,
    removerPorId,
    listarAtendimentosAdmin,
    atualizarStatusAdminSe
} from "../repositories/servicoRepository.js";

import { 
    buscarPorId as buscarPrestadorPorId, 
    buscarPorUsuarioId as buscarPrestadorDoUsuario, 
    atualizarPorId as atualizarPrestadorPorId 
} from "../repositories/prestadorRepository.js";

import { calcularMediaAvaliacaoPrestador } from "./prestadorService.js";

import { 
    buscarPorId as buscarContratantePorId, 
    buscarPorUsuarioId, 
    incrementarContratacoesConcluidas, 
    incrementarCancelamentos 
} from "../repositories/contratanteRepository.js";

import { normalizarCategorias } from "./categoriaService.js";
import { normalizarTermos } from "../utils/normalizarTexto.js";

import mongoose from "mongoose";
import { criarNotificacao } from "./notificacaoService.js";

export async function listarServicos() {
    return await buscarTodos();
}

export async function buscarServicoPorId(id) {
    return await buscarPorId(id);
}

export async function buscarServicosPorCategoriaId(id) {
    if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
        throw new Error("Informe um id de categoria válido");
    }

    return await buscarPorCategoriaId(id);
}

export async function buscarServicosPorCategoriaNome(nome) {
    if (typeof nome !== "string" || !nome.trim()) {
        throw new Error("Informe o nome da categoria");
    }

    return await buscarPorCategoriaNome(nome);
}

export async function buscarServicosPorTags(tags) {
    if (!Array.isArray(tags) || !tags.length || !tags.every(tag => typeof tag === "string" && tag.trim())) {
        throw new Error("Informe as tags como uma lista de textos");
    }

    return await buscarPorTags(tags);
}

export async function buscarServicosPorModalidadeAtendimento(modalidade) {
    if (typeof modalidade !== "string" || !["presencial", "remoto", "hibrido"].includes(modalidade)) {
        throw new Error("Modalidade de atendimento inválida");
    }

    return await buscarPorModalidadeAtendimento(modalidade);
}

export async function buscarServicosPorStatusPublicacao(status) {
    if (typeof status !== "string" || !["rascunho", "ativo", "pausado", "arquivado"].includes(status)) {
        throw new Error("Status de publicação inválido");
    }

    return await buscarPorStatusPublicacao(status);
}

const CAMPOS_EDITAVEIS = ["titulo", "descricao", "categoria", "tipoServico", "modalidadeAtendimento", "precificacao", "tags", "localAtendimento", "periodoDesejado"];

function copiarCamposEditaveis(dados, destino) {
    CAMPOS_EDITAVEIS.forEach(campo => {
        if (dados[campo] !== undefined) {
            destino[campo] = dados[campo];
        }
    });

    return destino;
}

// Categoria oficial do catálogo e tags padronizadas
async function normalizarClassificacao(campos, jaVinculadas) {
    if (campos.categoria !== undefined) {
        const [categoria] = await normalizarCategorias([campos.categoria], jaVinculadas);

        if (!categoria) {
            throw new Error("Informe a categoria do serviço");
        }

        campos.categoria = { ...campos.categoria, ...categoria };
    }

    if (campos.tags !== undefined) {
        campos.tags = normalizarTermos(campos.tags, "As tags");
    }

    return campos;
}

export async function criarServico(dados, usuarioId) {
    if (dados.avaliacao != null || dados.feedback != null) {
        throw new Error("Não é possível criar um serviço com avaliação ou feedback");
    }

    const meuPrestador = await buscarPrestadorDoUsuario(usuarioId);

    if (meuPrestador && (dados.prestadorId == null || String(dados.prestadorId) === String(meuPrestador._id))) {
        return await salvar(await normalizarClassificacao(copiarCamposEditaveis(dados, {
            prestadorId: meuPrestador._id,
            contratanteId: null,
            statusAtendimento: "Solicitado"
        }), meuPrestador.categorias));
    }

    if (dados.prestadorId == null) {
        throw new Error("Informe um prestador válido");
    }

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

    if (prestador.statusVerificacao === "rejeitado") {
        throw new Error("Prestador não está disponível para receber solicitações");
    }

    return await salvar(await normalizarClassificacao(copiarCamposEditaveis(dados, {
        contratanteId: contratante._id,
        prestadorId: prestador._id,
        statusAtendimento: "Solicitado"
    }), prestador.categorias));
}

export async function atualizarServico(id, dados) {
    const servicoAtual = await buscarPorId(id);

    if (!servicoAtual) {
        throw new Error("Serviço não encontrado");
    }

    if (servicoAtual.statusAtendimento !== "Solicitado") {
        throw new Error("Só é possível alterar um serviço que ainda está como Solicitado");
    }

    const prestador = await buscarPrestadorPorId(servicoAtual.prestadorId);
    const jaVinculadas = [servicoAtual.categoria, ...(prestador?.categorias ?? [])];

    return await atualizarPorId(id, await normalizarClassificacao(copiarCamposEditaveis(dados, {}), jaVinculadas));
}

const TRANSICOES_POR_PAPEL = {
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

export async function atualizarStatusServico(id, statusAtendimento, usuarioId) {
    const servico = await buscarPorId(id);

    if (!servico || !servico.ativo) {
        throw new Error("Serviço não encontrado");
    }

    if (!servico.contratanteId) {
        throw new Error("Este serviço faz parte do catálogo do prestador e não possui atendimento");
    }

    const prestador = await buscarPrestadorPorId(servico.prestadorId);
    const contratante = await buscarContratantePorId(servico.contratanteId);
    let papel;

    if (prestador?.ativo && prestador.usuarioId.toString() === usuarioId.toString()) {
        papel = "prestador";
    } else if (contratante?.ativo && contratante.usuarioId.toString() === usuarioId.toString()) {
        papel = "contratante";
    } else {
        throw new Error("Você não participa deste serviço");
    }

    if (typeof statusAtendimento !== "string" || !["Solicitado", "Aceito", "Em andamento", "Concluído", "Cancelado"].includes(statusAtendimento)) {
        throw new Error("Status de atendimento inválido");
    }

    if (!TRANSICOES_POR_PAPEL[papel][servico.statusAtendimento]?.includes(statusAtendimento)) {
        throw new Error(`O ${papel} não pode mudar o serviço de "${servico.statusAtendimento}" para "${statusAtendimento}"`);
    }

    // Transição condicional: se outra requisição já mudou o status, esta não aplica nada (nem os contadores)
    const atualizado = await atualizarStatusSe(id, servico.statusAtendimento, statusAtendimento, { statusAnterior: servico.statusAtendimento, statusNovo: statusAtendimento, alteradoPor: usuarioId, papel, criadoEm: new Date() });

    if (!atualizado) {
        throw new Error("O status deste serviço acabou de ser alterado. Atualize a página e confira a situação atual");
    }

    // Cada transição só é aplicada uma vez por serviço, então os contadores não duplicam
    if (statusAtendimento === "Concluído") {
        await atualizarPrestadorPorId(servico.prestadorId, { $inc: { "metricas.servicosConcluidos": 1 } });
        await incrementarContratacoesConcluidas(servico.contratanteId);
    }

    if (statusAtendimento === "Cancelado" && papel === "contratante") {
        await incrementarCancelamentos(servico.contratanteId);
    }

    return atualizado;
}

export async function listarAtendimentosAdministracao(statusAtendimento) {
    const permitidos = ["Solicitado", "Aceito", "Em andamento", "Concluído", "Cancelado"];

    if (statusAtendimento && !permitidos.includes(statusAtendimento)) {
        throw new Error("Status de atendimento inválido");
    }

    const filtro = statusAtendimento ? { statusAtendimento } : {};

    return await listarAtendimentosAdmin(filtro);
}

export async function intervirAtendimento(id, statusNovo, justificativa, adminId) {
    const permitidos = ["Solicitado", "Aceito", "Em andamento", "Concluído", "Cancelado"];
    const finalizados = ["Concluído", "Cancelado"];

    if (!permitidos.includes(statusNovo)) {
        throw new Error("Status de atendimento inválido");
    }

    if (typeof justificativa !== "string" || justificativa.trim().length < 10) {
        throw new Error("Informe uma justificativa com pelo menos 10 caracteres");
    }

    const servico = await buscarPorId(id);

    if (!servico || !servico.ativo || !servico.contratanteId) {
        throw new Error("Atendimento não encontrado");
    }

    if (finalizados.includes(servico.statusAtendimento)) {
        throw new Error("Atendimentos finalizados não podem ser alterados");
    }

    if (servico.statusAtendimento === statusNovo) {
        throw new Error("O atendimento já está neste status");
    }

    const historico = {
        statusAnterior: servico.statusAtendimento,
        statusNovo,
        alteradoPor: adminId,
        papel: "admin",
        justificativa: justificativa.trim(),
        criadoEm: new Date()
    };

    const atualizado = await atualizarStatusAdminSe(id, servico.statusAtendimento, statusNovo, historico);

    if (!atualizado) {
        throw new Error("O atendimento foi alterado por outra operação. Atualize a página");
    }

    if (statusNovo === "Concluído") {
        await atualizarPrestadorPorId(servico.prestadorId, { $inc: { "metricas.servicosConcluidos": 1 } });
        await incrementarContratacoesConcluidas(servico.contratanteId);
    }

    if (statusNovo === "Cancelado") {
        await incrementarCancelamentos(servico.contratanteId);
    }

    return atualizado;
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

    // Solicitações de contratantes são privadas: só serviços do catálogo do prestador podem ser publicados
    if (servico.contratanteId) {
        throw new Error("Solicitações de contratantes não podem ser publicadas no catálogo");
    }

    if (servico.statusPublicacao === "arquivado") {
        throw new Error("Serviço arquivado não pode ser reativado");
    }

    const prestador = await buscarPrestadorPorId(servico.prestadorId);

    if (!prestador || !prestador.ativo || prestador.statusVerificacao === "rejeitado") {
        throw new Error("Somente prestadores ativos e não rejeitados podem publicar serviços");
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

// O administrador remove qualquer serviço. O prestador remove os próprios, desde que não exista um atendimento em aberto com um contratante.
export async function removerServico(id, { peloAdmin = false } = {}) {
    const servico = await buscarPorId(id);

    if (!servico || !servico.ativo) {
        throw new Error("Serviço não encontrado");
    }

    // Serviço realizado faz parte do histórico das duas partes: ninguém remove
    if (servico.contratanteId && servico.statusAtendimento === "Concluído") {
        throw new Error("Um serviço concluído não pode ser removido");
    }

    const atendimentoEmAberto = servico.contratanteId && ["Solicitado", "Aceito"].includes(servico.statusAtendimento);

    if (!peloAdmin && atendimentoEmAberto) {
        throw new Error("Este serviço possui um atendimento em aberto. Recuse, cancele ou conclua o atendimento antes de remover");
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

const PRAZO_EDICAO_AVALIACAO = 7 * 24 * 60 * 60 * 1000; // 7 dias, contados da avaliação original

// Uma falha ao notificar não desfaz a alteração já gravada
async function avisar(usuarioId, dados) {
    try {
        await criarNotificacao(usuarioId, dados);
    } catch (erro) {
        console.error("Não foi possível gerar a notificação:", erro.message);
    }
}

export async function editarFeedbackServico(id, { nota, comentario }) {
    const session = await mongoose.startSession();
    let servico;

    try {
        await session.withTransaction(async () => {
            servico = await atualizarFeedbackSe(id, {
                ativo: true,
                "feedback.criadoEm": { $gte: new Date(Date.now() - PRAZO_EDICAO_AVALIACAO) },
                "feedback.ocultadoEm": null
            }, {
                "feedback.nota": nota,
                "feedback.comentario.texto": comentario.texto.trim(),
                "feedback.editadoEm": new Date()
            }, session);

            if (!servico) {
                throw new Error("A avaliação só pode ser alterada em até 7 dias e se não tiver sido moderada");
            }

            await calcularMediaAvaliacaoPrestador(servico.prestadorId, session);
        });
    } finally {
        await session.endSession();
    }

    const prestador = await buscarPrestadorPorId(servico.prestadorId);

    if (prestador) {
        await avisar(prestador.usuarioId, {
            titulo: "Avaliação atualizada",
            texto: `A avaliação do serviço "${servico.titulo}" foi alterada.`,
            evento: "Avaliação",
            link: "pages/prestador/avaliacoes.html"
        });
    }

    return servico;
}

// Para o administrador conferir a avaliação citada em uma denúncia
export async function buscarFeedbackServico(id) {
    const servico = await buscarPorId(id);
    return servico ? { titulo: servico.titulo, feedback: servico.feedback ?? null } : null;
}

export async function ocultarComentarioServico(id, motivo, adminId) {
    if (typeof motivo !== "string" || motivo.trim().length < 10) {
        throw new Error("Informe o motivo com pelo menos 10 caracteres");
    }

    const atual = await buscarPorId(id);

    if (!atual) {
        return null;
    }

    const texto = atual.feedback?.comentario?.texto;

    if (!texto) {
        throw new Error("Este serviço não possui comentário para ocultar");
    }

    // A nota permanece: somente o texto deixa de ser exibido
    const servico = await atualizarFeedbackSe(id, { "feedback.comentario.texto": texto }, {
        "feedback.comentario.texto": "",
        "feedback.ocultadoEm": new Date(),
        "feedback.moderacao": { motivo: motivo.trim(), adminId, textoOriginal: texto }
    });

    if (!servico) {
        throw new Error("O comentário foi alterado. Confira novamente antes de ocultar");
    }

    const contratante = await buscarContratantePorId(servico.contratanteId);

    if (contratante) {
        await avisar(contratante.usuarioId, {
            titulo: "Comentário ocultado pela moderação",
            texto: `O seu comentário sobre "${servico.titulo}" foi ocultado. Motivo: ${motivo.trim()}`,
            evento: "Conta",
            link: "pages/contratante/avaliacoes.html"
        });
    }

    return servico;
}
