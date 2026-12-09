import { get, post, put, del } from "./httpClient.js";

export async function listar() { return await get("/contratantes"); }
export async function buscarMeuPerfil() { return await get("/contratantes/meu-perfil"); }
export async function buscarPorId(id) { return await get(`/contratantes/${id}`); }
export async function buscarAtivos() { return await post("/contratantes/ativos"); }
export async function buscarPorTipoPessoa(tipoPessoa) { return await post("/contratantes/filtrar-por-tipo-pessoa", { tipoPessoa }); }
export async function criar(dados) { return await post("/contratantes", dados); }
export async function atualizar(id, dados) { return await put(`/contratantes/${id}`, dados); }
export async function remover(id) { return await del(`/contratantes/${id}`); }
