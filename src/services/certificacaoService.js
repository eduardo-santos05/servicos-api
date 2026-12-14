import { buscarPorId, buscarComCertificacoes, atualizarCertificacao } from "../repositories/prestadorRepository.js";
import { validarComprovante } from "../utils/validarCampos.js";
import { limparTexto } from "../utils/normalizarTexto.js";

const situacao = (c) => c.verificado ? "aprovada" : c.rejeitado ? "rejeitada" : "pendente";

export async function listarCertificacoes() {
    const prestadores = await buscarComCertificacoes();

    return prestadores.flatMap(p => p.certificacoes.map(c => ({
        _id: String(c._id),
        prestadorId: String(p._id),
        prestadorNome: p.nomeExibicao,
        nome: c.nome,
        codigoRegistro: c.codigoRegistro,
        temDocumento: Boolean(c.documentoUrl),
        documentoEnviadoEm: c.documentoEnviadoEm ?? null,
        motivoRejeicao: c.motivoRejeicao,
        situacao: situacao(c)
    })));
}

// Disponível para o dono do perfil e para o administrador; null vira 404
export async function buscarComprovante(prestadorId, certificacaoId, usuario) {
    const prestador = await buscarPorId(prestadorId);
    const podeVer = prestador && (usuario.perfis.includes("admin") || String(prestador.usuarioId) === usuario.id);

    return podeVer ? prestador.certificacoes.id(certificacaoId)?.documentoUrl ?? null : null;
}

export async function enviarComprovante(prestadorId, certificacaoId, usuarioId, documento) {
    const prestador = await buscarPorId(prestadorId);

    if (!prestador || String(prestador.usuarioId) !== usuarioId) {
        return null;
    }

    // Um novo comprovante sempre volta para análise
    return await atualizarCertificacao(prestadorId, certificacaoId, {
        documentoUrl: validarComprovante(documento),
        documentoEnviadoEm: new Date(),
        verificado: false,
        rejeitado: false,
        motivoRejeicao: ""
    });
}

export async function avaliarCertificacao(prestadorId, certificacaoId, { situacao: nova, motivo, documentoEnviadoEm } = {}) {
    if (!["aprovada", "rejeitada", "pendente"].includes(nova)) {
        throw new Error("Situação inválida. Use: aprovada, rejeitada, pendente");
    }

    const motivoRejeicao = nova === "rejeitada" ? limparTexto(motivo) : "";

    if (nova === "rejeitada" && !motivoRejeicao) {
        throw new Error("Informe o motivo da rejeição");
    }

    if (motivoRejeicao.length > 300) {
        throw new Error("O motivo aceita até 300 caracteres");
    }

    // Se o prestador trocou o comprovante depois que o administrador abriu a lista, nada é alterado
    const condicao = documentoEnviadoEm !== undefined ? { documentoEnviadoEm } : {};

    return await atualizarCertificacao(prestadorId, certificacaoId, {
        verificado: nova === "aprovada",
        rejeitado: nova === "rejeitada",
        motivoRejeicao
    }, condicao);
}
