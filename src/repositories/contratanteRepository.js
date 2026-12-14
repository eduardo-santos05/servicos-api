import Contratante from "../models/Contratante.js";

export async function buscarTodos() {
    return await Contratante.find({ ativo: true });
}

export async function buscarPorId(id) {
    return await Contratante.findById(id);
}

export async function buscarPorUsuarioId(usuarioId) {
    return await Contratante.findOne({ usuarioId, ativo: true });
}

export async function buscarAtivos() {
    return await Contratante.find({ ativo: true });
}

export async function buscarInativos() {
    return await Contratante.find({ ativo: false });
}

export async function buscarPorTipoPessoa(tipoPessoa) {
    return await Contratante.find({ tipoPessoa, ativo: true });
}

export async function salvar(dados) {
    return await Contratante.create(dados);
}

export async function atualizarPorId(id, usuarioId, dados) {
    return await Contratante.findOneAndUpdate({ _id: id, usuarioId, ativo: true }, dados, { new: true, runValidators: true });
}

export async function removerPorId(id) {
    return await Contratante.findByIdAndDelete(id);
}

export async function incrementarContratacoesConcluidas(id) {
    return await Contratante.findByIdAndUpdate(id, { $inc: { "metricas.contratacoesConcluidas": 1 } }, { new: true });
}

export async function incrementarCancelamentos(id) {
    return await Contratante.findByIdAndUpdate(id, { $inc: { "metricas.cancelamentos": 1 } }, { new: true });
}
