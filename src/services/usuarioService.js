import { cadastrarUsuario } from "./authService.js";
import {
    buscarTodos,
    buscarPorId,
    buscarAtivos,
    buscarPorPerfil,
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
    return await buscarPorPerfil(perfil)
}

export async function criarUsuario(dados) {
    return await cadastrarUsuario(dados);
}

export async function atualizarUsuario(id, dados) {
    const campos = {};

    ["nome", "email"].forEach(campo => { 
        if (dados[campo] !== undefined) {
            campos[campo] = dados[campo]; 
        }
    });

    if (campos.email !== undefined) {
        campos.email = String(campos.email).trim().toLowerCase();
    }
    
    return await atualizarPorId(id, { $set: campos });
}

export async function removerUsuario(id) {
    return await removerPorId(id)
}