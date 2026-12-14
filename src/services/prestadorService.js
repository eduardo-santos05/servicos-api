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
import { documentoEmUsoPorOutraConta } from "../repositories/documentoRepository.js";
import { normalizarContato, validarFotoPerfil, validarPortfolio } from "../utils/validarCampos.js";
import { chaveDeTexto, limparTexto, normalizarTermos } from "../utils/normalizarTexto.js";
import { normalizarCategorias } from "./categoriaService.js";
import { alteraIdentidade, prepararIdentidade, traduzirErroDeDuplicidade } from "../utils/identidade.js";

export async function listarPrestadores() {
    return await buscarTodos();
}

export async function buscarPrestadorPorId(id) {
    return await buscarPublicoPorId(id);
}

// Nota, comentário, data e categoria das avaliações; null quando o prestador não está ativo
export async function listarAvaliacoesDoPrestador(id) {
    if (!await buscarPublicoPorId(id)) {
        return null;
    }

    const servicos = await buscarPorPrestadorId(id);

    return servicos
        .filter(s => typeof s.feedback?.nota === "number")
        .map(s => ({
            nota: s.feedback.nota,
            comentario: s.feedback.comentario?.texto,
            criadoEm: s.feedback.criadoEm,
            editadoEm: s.feedback.editadoEm,
            ocultadoEm: s.feedback.ocultadoEm,
            categoria: s.categoria?.nome
        }))
        .sort((a, b) => b.criadoEm - a.criadoEm);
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

// Campos que não fazem parte da identificação (essa é tratada por prepararIdentidade)
const camposPermitidos = ["biografia", "fotoPerfilUrl", "contato", "endereco", "categorias", "especialidades", "certificacoes", "portfolio", "disponibilidade"];

// "verificado" é definido pela plataforma, nunca pelo prestador: só permanece em uma certificação
// já salva cujo nome e código não mudaram
function normalizarCertificacoes(lista, atuais = []) {
    if (!Array.isArray(lista)) {
        throw new Error("As certificações devem ser uma lista");
    }

    const chave = (c) => `${chaveDeTexto(c.nome)}|${chaveDeTexto(c.codigoRegistro)}`;
    const resultado = new Map();
    const usados = new Set();

    for (const item of lista) {
        const nome = limparTexto(item?.nome);
        const codigoRegistro = limparTexto(item?.codigoRegistro);

        if (!nome && !codigoRegistro) {
            continue;
        }

        if (!nome) {
            throw new Error("Informe o nome da certificação");
        }

        if (nome.length > 150 || codigoRegistro.length > 60) {
            throw new Error("A certificação aceita até 150 caracteres no nome e 60 no código de registro");
        }

        const certificacao = { nome, codigoRegistro };
        const livre = (c) => !usados.has(String(c._id));
        const igual = atuais.find(c => livre(c) && chave(c) === chave(certificacao));
        // Nome ou código alterado: mantém o registro e o comprovante, mas volta para análise
        const anterior = igual ?? atuais.find(c => livre(c) && item?._id && String(c._id) === String(item._id));
        if (anterior) usados.add(String(anterior._id));

        resultado.set(chave(certificacao), {
            ...certificacao,
            ...(anterior?._id ? { _id: anterior._id } : {}),
            // O comprovante só entra pela rota de envio de documento, nunca pelo perfil
            documentoUrl: anterior?.documentoUrl,
            documentoEnviadoEm: anterior?.documentoEnviadoEm,
            verificado: igual?.verificado === true,
            rejeitado: igual?.rejeitado === true,
            motivoRejeicao: igual?.motivoRejeicao
        });
    }

    if (resultado.size > 10) {
        throw new Error("São aceitas até 10 certificações");
    }

    return [...resultado.values()];
}

// Categorias saem do catálogo; especialidades são texto livre padronizado
async function normalizarClassificacao(campos, atual) {
    if (campos.portfolio !== undefined) {
        campos.portfolio = validarPortfolio(campos.portfolio, atual?.portfolio);
    }

    if (campos.categorias !== undefined) {
        campos.categorias = await normalizarCategorias(campos.categorias, atual?.categorias);
    }

    if (campos.especialidades !== undefined) {
        campos.especialidades = normalizarTermos(campos.especialidades);
    }

    if (campos.certificacoes !== undefined) {
        campos.certificacoes = normalizarCertificacoes(campos.certificacoes, atual?.certificacoes);
    }

    return campos;
}

async function garantirDocumentoLivre(documento, usuarioId) {
    if (documento && await documentoEmUsoPorOutraConta(documento, usuarioId)) {
        throw new Error("Este CPF/CNPJ já está cadastrado em outra conta");
    }
}

// "atual" é o perfil já salvo (na atualização). A identificação (tipo, documentos, nomes) só é
// revalidada quando a requisição mexe nela, para não bloquear edições parciais (portfólio, disponibilidade...).
function montarCampos(dados, atual) {
    const campos = {};

    if (!atual || alteraIdentidade(dados)) {
        Object.assign(campos, prepararIdentidade(dados, atual));
    }

    camposPermitidos.forEach(c => {
        if (dados[c] !== undefined) {
            campos[c] = dados[c];
        }
    });

    return campos;
}

export async function criarPrestador(dados) {
    validarBloqueioMetricas(dados);
    normalizarCamposDeContato(dados);

    const usuarioId = dados.usuarioId;

    if (!usuarioId) {
        throw new Error("Usuário não identificado para criação do perfil");
    }

    if (await buscarPorUsuarioId(usuarioId)) {
        throw new Error("Este usuário já possui um perfil de prestador");
    }

    const novo = { usuarioId, ...await normalizarClassificacao(montarCampos(dados)) };

    await garantirDocumentoLivre(novo.documento, usuarioId);

    let p;

    try {
        p = await salvar(novo);
    } catch (erro) {
        throw traduzirErroDeDuplicidade(erro);
    }

    await atualizarUsuarioPorId(usuarioId, {
        $addToSet: { perfis: "prestador" },
        $set: { prestadorId: p._id }
    });

    return p;
}

export async function atualizarPrestador(id, usuarioId, dados) {
    validarBloqueioMetricas(dados);
    normalizarCamposDeContato(dados);

    const atual = await buscarPorId(id);

    // Perfil inexistente ou de outra conta: o controller responde 404
    if (!atual || !atual.ativo || String(atual.usuarioId) !== String(usuarioId)) {
        return null;
    }

    const atualizacao = await normalizarClassificacao(montarCampos(dados, atual), atual);

    await garantirDocumentoLivre(atualizacao.documento, usuarioId);

    try {
        return await atualizarPorUsuarioId(id, usuarioId, { $set: atualizacao });
    } catch (erro) {
        throw traduzirErroDeDuplicidade(erro);
    }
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
