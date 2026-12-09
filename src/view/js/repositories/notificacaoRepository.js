import { get, put, del } from "./httpClient.js";

export async function listar() { return await get("/notificacoes"); }
export async function marcarComoLida(id) { return await put(`/notificacoes/${id}/lida`); }
export async function marcarTodasComoLidas() { return await put("/notificacoes/lidas"); }
export async function remover(id) { return await del(`/notificacoes/${id}`); }
