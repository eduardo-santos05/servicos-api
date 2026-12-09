import {
    buscarPorId,
    buscarPorContratanteId,
    buscarPorPrestadorId
} from "../repositories/servicoRepository.js";
import { buscarPorUsuarioId as buscarContratanteDoUsuario } from "../repositories/contratanteRepository.js";
import { buscarPorUsuarioId as buscarPrestadorDoUsuario } from "../repositories/prestadorRepository.js";

// Serviços em que o usuário logado é o contratante (em qualquer status de publicação)
export async function listarMeusServicosComoContratante(usuarioId) {
    const contratante = await buscarContratanteDoUsuario(usuarioId);

    if (!contratante) {
        throw new Error("Perfil de contratante não encontrado");
    }

    return await buscarPorContratanteId(contratante._id);
}

// Serviços em que o usuário logado é o prestador (em qualquer status de publicação)
export async function listarMeusServicosComoPrestador(usuarioId) {
    const prestador = await buscarPrestadorDoUsuario(usuarioId);

    if (!prestador) {
        throw new Error("Perfil de prestador não encontrado");
    }

    const servicos = await buscarPorPrestadorId(prestador._id);

    return servicos.filter(servico => servico.ativo);
}

// Um serviço do qual o usuário logado participa, mesmo que ainda não esteja publicado
export async function buscarMeuServico(id, usuarioId) {
    const servico = await buscarPorId(id);

    if (!servico || !servico.ativo) {
        return null;
    }

    const contratante = await buscarContratanteDoUsuario(usuarioId);
    const prestador = await buscarPrestadorDoUsuario(usuarioId);
    const ehContratante = contratante && String(contratante._id) === String(servico.contratanteId);
    const ehPrestador = prestador && String(prestador._id) === String(servico.prestadorId);

    if (!ehContratante && !ehPrestador) {
        throw new Error("Você não participa deste serviço");
    }

    return servico;
}
