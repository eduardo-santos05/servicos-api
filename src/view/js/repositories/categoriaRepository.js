import { get, post, put, del } from "./httpClient.js";

export async function listar() { return await get("/categorias"); }
export async function listarTodas() { return await get("/categorias/todas"); }
export async function buscarPorId(id) { return await get(`/categorias/${id}`); }
export async function criar(dados) { return await post("/categorias", dados); }
export async function atualizar(id, dados) { return await put(`/categorias/${id}`, dados); }
export async function atualizarSituacao(id, ativo) { return await put(`/categorias/${id}/situacao`, { ativo }); }
export async function remover(id) { return await del(`/categorias/${id}`); }
