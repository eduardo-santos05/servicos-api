import Usuario from "../models/Usuario.js";
import RecuperacaoSenha from "../models/RecuperacaoSenha.js";

// Repository: a ÚNICA camada que usa o Model (fala com o banco)

export async function buscarUsuarioComSenhaPorId(id) {
    return await Usuario.findById(id).select("+senhaHash");
}

export async function atualizarSenhaHash(id, senhaHash) {
    return await Usuario.findByIdAndUpdate(id, { $set: { senhaHash } }, { new: true, runValidators: true }).select("-senhaHash");
}

export async function salvarRecuperacao(dados) {
    return await RecuperacaoSenha.create(dados);
}

export async function removerRecuperacoesDoUsuario(usuarioId) {
    return await RecuperacaoSenha.deleteMany({ usuarioId });
}

// Marca o pedido como usado na mesma operação, para o token valer uma única vez
export async function usarRecuperacao(tokenHash) {
    return await RecuperacaoSenha.findOneAndUpdate(
        { tokenHash, usadoEm: null, expiraEm: { $gt: new Date() } },
        { $set: { usadoEm: new Date() } },
        { new: true }
    );
}
