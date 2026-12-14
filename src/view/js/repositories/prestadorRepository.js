import { get, post, put, del } from "./httpClient.js";

export async function listar() { return await get("/prestadores"); }
export async function buscarMeuPerfil() { return await get("/prestadores/meu-perfil"); }
export async function buscarPorId(id) { return await get(`/prestadores/${id}`); }
export async function listarAvaliacoes(id) { return await get(`/prestadores/${id}/avaliacoes`); }
export async function buscarAtivos() { return await post("/prestadores/ativos"); }
export async function buscarPorTipoPessoa(tipoPessoa) { return await post("/prestadores/filtrar-por-tipo-pessoa", { tipoPessoa }); }
export async function buscarPorCategoriaId(id) { return await post("/prestadores/filtrar-por-id-da-categoria", { id }); }
export async function buscarPorCategoriaNome(nome) { return await post("/prestadores/filtrar-por-nome-da-categoria", { nome }); }
export async function criar(dados) { return await post("/prestadores", dados); }
export async function atualizar(id, dados) { return await put(`/prestadores/${id}`, dados); }
export async function atualizarVerificacao(id, statusVerificacao) { return await put(`/prestadores/${id}/verificacao`, { statusVerificacao }); }
export async function remover(id) { return await del(`/prestadores/${id}`); }

export async function listarCertificacoes() { return await get("/prestadores/certificacoes"); }
export async function buscarDocumento(id, certificacaoId) { return await get(`/prestadores/${id}/certificacoes/${certificacaoId}/documento`); }
export async function enviarDocumento(id, certificacaoId, documento) { return await put(`/prestadores/${id}/certificacoes/${certificacaoId}/documento`, { documento }); }
export async function avaliarCertificacao(id, certificacaoId, dados) { return await put(`/prestadores/${id}/certificacoes/${certificacaoId}`, dados); }
