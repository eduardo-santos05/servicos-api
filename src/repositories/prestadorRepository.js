import Prestador from "../models/Prestador.js";

const OCULTAR_NO_PUBLICO = "-documento -usuarioId -dadosRecebimento -__v";

export async function buscarTodos() {
    return await Prestador.find({ ativo: true, statusVerificacao: "verificado" }).select(OCULTAR_NO_PUBLICO);
}

export async function buscarPublicoPorId(id) {
    return await Prestador.findOne({ _id: id, ativo: true, statusVerificacao: "verificado" }).select(OCULTAR_NO_PUBLICO);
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
    return await Prestador.find({ ativo: true, statusVerificacao: "verificado" }).select(OCULTAR_NO_PUBLICO);
}

export async function buscarInativos() {
    return await Prestador.find({ ativo: false });
}

export async function buscarPorTipoPessoa(tipoPessoa) {
    return await Prestador.find({ tipoPessoa, ativo: true, statusVerificacao: "verificado" }).select(OCULTAR_NO_PUBLICO);
}

export async function buscarPorCategoriaId(id) {
    return await Prestador.find({ "categorias.id": id, ativo: true, statusVerificacao: "verificado" }).select(OCULTAR_NO_PUBLICO);
}

export async function buscarPorCategoriaNome(nome) {
    return await Prestador.find({ "categorias.nome": nome, ativo: true, statusVerificacao: "verificado" }).select(OCULTAR_NO_PUBLICO);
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