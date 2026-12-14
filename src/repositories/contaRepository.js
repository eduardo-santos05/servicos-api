import Usuario from "../models/Usuario.js";
import RecuperacaoSenha from "../models/RecuperacaoSenha.js";
import ConfirmacaoEmail from "../models/ConfirmacaoEmail.js";
import Prestador from "../models/Prestador.js";
import Contratante from "../models/Contratante.js";
import Servico from "../models/Servico.js";
import Notificacao from "../models/Notificacao.js";

// Repository: a ÚNICA camada que usa o Model (fala com o banco)

export async function buscarUsuarioComSenhaPorId(id) {
    return await Usuario.findById(id).select("+senhaHash");
}

// Grava a nova senha e registra o momento: as sessões anteriores deixam de valer
export async function atualizarSenhaHash(id, senhaHash, camposExtras = {}) {
    return await Usuario.findByIdAndUpdate(id, { $set: { senhaHash, senhaAlteradaEm: new Date(), ...camposExtras } }, { new: true, runValidators: true }).select("-senhaHash");
}

export async function salvarRecuperacao(dados) {
    return await RecuperacaoSenha.create(dados);
}

export async function removerRecuperacoesDoUsuario(usuarioId) {
    return await RecuperacaoSenha.deleteMany({ usuarioId });
}

// Marca o pedido como usado na mesma operação, para o token valer uma única vez
export async function usarRecuperacao(tokenHash) {
    return await RecuperacaoSenha.findOneAndUpdate({ tokenHash, usadoEm: null, expiraEm: { $gt: new Date() } }, { $set: { usadoEm: new Date() } }, { new: true });
}

/* Confirmação de e-mail */
export async function salvarConfirmacaoEmail(dados) {
    return await ConfirmacaoEmail.create(dados);
}

export async function removerConfirmacoesDoUsuario(usuarioId) {
    return await ConfirmacaoEmail.deleteMany({ usuarioId });
}

// Remove o pedido na mesma operação, para o token valer uma única vez
export async function usarConfirmacaoEmail(tokenHash) {
    return await ConfirmacaoEmail.findOneAndDelete({ tokenHash, expiraEm: { $gt: new Date() } });
}

/* Situação dos perfis */

// Os perfis de contratante e prestador acompanham a situação da conta: conta inativa não aparece
// nas pesquisas nem recebe solicitações, e ao reativar a conta os perfis voltam.
export async function definirSituacaoDosPerfis(usuarioId, ativo) {
    await Promise.all([
        Prestador.updateMany({ usuarioId }, { $set: { ativo } }),
        Contratante.updateMany({ usuarioId }, { $set: { ativo } })
    ]);
}

/* Exclusão definitiva */
export async function buscarContasComExclusaoVencida(data = new Date()) {
    return await Usuario.find({ exclusaoAgendadaPara: { $ne: null, $lte: data } });
}

// Apaga a conta e os dados ligados a ela. Os serviços ficam no histórico da outra parte,
// mas são desativados para não aparecerem mais nas listagens.
export async function excluirContaDefinitivamente(usuario) {
    const prestador = await Prestador.findOne({ usuarioId: usuario._id }).select("_id");
    const contratante = await Contratante.findOne({ usuarioId: usuario._id }).select("_id");

    const filtrosServico = [];
    if (prestador) filtrosServico.push({ prestadorId: prestador._id });
    if (contratante) filtrosServico.push({ contratanteId: contratante._id });

    if (filtrosServico.length) {
        await Servico.updateMany({ $or: filtrosServico }, { $set: { ativo: false } });
    }

    if (prestador) await Prestador.deleteOne({ _id: prestador._id });
    if (contratante) await Contratante.deleteOne({ _id: contratante._id });

    await Notificacao.deleteMany({ usuarioId: usuario._id });
    await RecuperacaoSenha.deleteMany({ usuarioId: usuario._id });
    await ConfirmacaoEmail.deleteMany({ usuarioId: usuario._id });

    return await Usuario.deleteOne({ _id: usuario._id });
}

export async function buscarPreferenciasUsuario(usuarioId) {
    const usuario = await Usuario.findById(usuarioId).select("preferencias");
    return usuario?.preferencias ?? null;
}

export async function atualizarPreferenciasUsuario(usuarioId, preferencias) {
    const usuario = await Usuario.findByIdAndUpdate(usuarioId, { $set: { preferencias } }, { new: true, runValidators: true }).select("preferencias");

    return usuario?.preferencias ?? null;
}
