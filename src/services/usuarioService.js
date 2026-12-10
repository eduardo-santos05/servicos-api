import { cadastrarUsuario } from "./authService.js";
import {
    buscarTodos,
    buscarPorId,
    buscarAtivos,
    buscarPorPerfil,
    buscarPorEmail,
    atualizarPorId,
    removerPorId
} from "../repositories/usuarioRepository.js";

export async function listarUsuarios() {
    return await buscarTodos();
}

export async function buscarUsuarioPorId(id) {
    return await buscarPorId(id);
}

export async function buscarUsuariosAtivos() {
    return await buscarAtivos();
}

export async function buscarUsuariosPorPerfil(perfil) {
    if (typeof perfil !== "string" || !["contratante", "prestador", "admin"].includes(perfil)) {
        throw new Error("Perfil inválido");
    }

    return await buscarPorPerfil(perfil);
}

export async function criarUsuario(dados) {
    const { usuario } = await cadastrarUsuario(dados);
    return usuario;
}

export async function atualizarUsuario(id, dados, solicitante) {
    const ehAdmin = solicitante.perfis?.includes("admin");
    const ehProprioUsuario = String(id) === String(solicitante.id);

    if (!ehAdmin && !ehProprioUsuario) {
        throw new Error("Você não tem permissão para atualizar esta conta");
    }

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

        if (existente && String(existente._id) !== String(id)) {
            throw new Error("E-mail já cadastrado");
        }
    }

    if (Object.keys(campos).length === 0) {
        throw new Error("Informe ao menos um campo para atualizar");
    }

    return await atualizarPorId(id, { $set: campos });
}

export async function removerUsuario(id, solicitante) {
    if (!solicitante.perfis?.includes("admin")) {
        throw new Error("Somente administradores podem remover usuários");
    }

    if (String(id) === String(solicitante.id)) {
        throw new Error("Você não pode remover a sua própria conta");
    }

    const usuario = await buscarPorId(id);

    if (!usuario) {
        return null;
    }

    if (usuario.perfis?.includes("contratante") || usuario.perfis?.includes("prestador")) {
        throw new Error("O usuário possui perfil de contratante ou prestador. Remova esses perfis antes");
    }

    return await removerPorId(id);
}