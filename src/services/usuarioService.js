import { cadastrarUsuario } from "./authService.js";
import {
    buscarTodos,
    buscarPorId,
    buscarAtivos,
    buscarPorPerfil,
    buscarPorEmail,
    salvar,
    atualizarPorId,
    removerPorId
} from "../repositories/usuarioRepository.js"

export async function listarUsuarios() {
    return await buscarTodos()
}

export async function buscarUsuarioPorId(id) {
    return await buscarPorId(id)
}

export async function buscarUsuariosAtivos() {
    return await buscarAtivos()
}

export async function buscarUsuariosPorPerfil(perfil) {
    if (typeof perfil !== "string" || !["contratante", "prestador", "admin"].includes(perfil)) {
        throw new Error("Perfil inválido");
    }

    return await buscarPorPerfil(perfil)
}

export async function criarUsuario(dados) {
    return await cadastrarUsuario(dados);
}

export async function atualizarUsuario(id, dados) {
    const campos = {};

    if (dados.nome !== undefined) {
        if (typeof dados.nome !== "string" || !dados.nome.trim()) {
            throw new Error("O nome é obrigatório");
        }

        campos.nome = dados.nome.trim();
    }

    if (dados.email !== undefined) {
        if (typeof dados.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) {
            throw new Error("Informe um e-mail válido");
        }

        campos.email = dados.email.trim().toLowerCase();

        const existente = await buscarPorEmail(campos.email);

        if (existente && existente._id.toString() !== String(id)) {
            throw new Error("E-mail já cadastrado");
        }
    }

    return await atualizarPorId(id, { $set: campos });
}

export async function removerUsuario(id, solicitanteId) {
    if (String(id) === String(solicitanteId)) {
        throw new Error("Você não pode remover a sua própria conta");
    }

    const usuario = await buscarPorId(id);

    if (!usuario) {
        return null;
    }

    if (usuario.perfis.includes("contratante") || usuario.perfis.includes("prestador")) {
        throw new Error("O usuário possui perfil de contratante ou prestador. Remova esses perfis antes");
    }

    return await removerPorId(id);
}
