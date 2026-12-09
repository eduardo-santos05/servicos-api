import Notificacao from "../models/Notificacao.js";

// Repository: a ÚNICA camada que usa o Model (fala com o banco)

export async function buscarPorUsuarioId(usuarioId) {
    return await Notificacao.find({ usuarioId }).sort({ criadoEm: -1 });
}

export async function salvar(dados) {
    return await Notificacao.create(dados);
}

// Só altera a notificação se ela pertencer ao usuário informado
export async function marcarComoLida(id, usuarioId) {
    return await Notificacao.findOneAndUpdate({ _id: id, usuarioId }, { $set: { lida: true } }, { new: true, runValidators: true });
}

export async function marcarTodasComoLidas(usuarioId) {
    return await Notificacao.updateMany({ usuarioId, lida: false }, { $set: { lida: true } });
}

export async function removerPorId(id, usuarioId) {
    return await Notificacao.findOneAndDelete({ _id: id, usuarioId });
}
