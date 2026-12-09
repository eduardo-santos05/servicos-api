import { get, post, put } from "./httpClient.js";

export async function listar() { return await get("/denuncias"); }
export async function listarMinhas() { return await get("/denuncias/minhas"); }
export async function buscarPorId(id) { return await get(`/denuncias/${id}`); }
export async function buscarPorStatus(status) { return await post("/denuncias/filtrar-por-status", { status }); }
export async function criar(dados) { return await post("/denuncias", dados); }
export async function registrarProvidencia(id, providencia) { return await put(`/denuncias/${id}/providencia`, { providencia }); }
