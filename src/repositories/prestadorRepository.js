import mongoose from "mongoose";
import Prestador from "../models/Prestador.js";

// As listagens devolvem todos os prestadores ativos; a resposta indica quem está verificado
const OCULTAR_NO_PUBLICO = "-documento -cpfResponsavel -razaoSocialOuNomeCompleto -usuarioId -__v -certificacoes.documentoUrl";
// Nas listagens o portfólio fica de fora: as imagens só são carregadas na página do prestador
const OCULTAR_NA_LISTA = `${OCULTAR_NO_PUBLICO} -portfolio`;

export async function buscarTodos() {
    return await Prestador.find({ ativo: true }).select(OCULTAR_NA_LISTA);
}

export async function buscarPublicoPorId(id) {
    return await Prestador.findOne({ _id: id, ativo: true }).select(OCULTAR_NO_PUBLICO);
}

export async function buscarPorId(id, session = null) {
    const q = Prestador.findById(id);

    if (session) {
        q.session(session);
    }

    return await q;
}

export async function buscarPorUsuarioId(usuarioId) {
    return await Prestador.findOne({ usuarioId, ativo: true });
}

export async function buscarAtivos() {
    return await Prestador.find({ ativo: true }).select(OCULTAR_NA_LISTA);
}

export async function buscarInativos() {
    return await Prestador.find({ ativo: false });
}

export async function buscarPorTipoPessoa(tipoPessoa) {
    return await Prestador.find({ tipoPessoa, ativo: true }).select(OCULTAR_NA_LISTA);
}

export async function buscarPorCategoriaId(id) {
    return await Prestador.find({ "categorias.id": id, ativo: true }).select(OCULTAR_NA_LISTA);
}

export async function buscarPorCategoriaNome(nome) {
    return await Prestador.find({ "categorias.nome": nome, ativo: true }).select(OCULTAR_NA_LISTA);
}

export async function salvar(dados) {
    return await Prestador.create(dados);
}

export async function atualizarPorId(id, dados, session = null) {
    return await Prestador.findByIdAndUpdate(id, dados, { new: true, runValidators: true, session });
}

export async function atualizarPorUsuarioId(id, usuarioId, dados) {
    return await Prestador.findOneAndUpdate({ _id: id, usuarioId, ativo: true }, dados, { new: true, runValidators: true });
}

export async function removerPorId(id) {
    return await Prestador.findByIdAndDelete(id);
}

export async function buscarComCertificacoes() {
    return await Prestador.find({ ativo: true, "certificacoes.0": { $exists: true } }).select("nomeExibicao certificacoes");
}

// Atualiza uma única certificação. "condicao" restringe o registro (ex.: comprovante que o administrador analisou)
export async function atualizarCertificacao(id, certificacaoId, campos, condicao = {}) {
    const $set = Object.fromEntries(Object.entries(campos).map(([campo, valor]) => [`certificacoes.$.${campo}`, valor]));

    return await Prestador.findOneAndUpdate(
        { _id: id, ativo: true, certificacoes: { $elemMatch: { _id: certificacaoId, ...condicao } } },
        { $set },
        { new: true, runValidators: true }
    );
}

// O nome da categoria é copiado em cada prestador; ao renomear no catálogo, a cópia acompanha
export async function renomearCategoriaNosPrestadores(id, nome) {
    const categoriaId = new mongoose.Types.ObjectId(String(id));

    return await Prestador.updateMany({ "categorias.id": categoriaId }, { $set: { "categorias.$[c].nome": nome } }, { arrayFilters: [{ "c.id": categoriaId }] });
}
