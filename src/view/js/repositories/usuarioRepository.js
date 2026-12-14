import { get, post, put, del } from "./httpClient.js";

export async function listar() { return await get("/usuarios"); }
export async function buscarMeuPerfil(opcoes) { return await get("/usuarios/meu-perfil", opcoes); }
export async function buscarPorId(id) { return await get(`/usuarios/${id}`); }
export async function buscarAtivos() { return await post("/usuarios/ativos"); }
export async function buscarPorPerfil(perfis) { return await post("/usuarios/buscar-por-perfil", { perfis }); }
export async function criar(dados) { return await post("/usuarios", dados); }
export async function atualizar(id, dados) { return await put(`/usuarios/${id}`, dados); }
export async function remover(id) { return await del(`/usuarios/${id}`); }
