import { get, post, put, del } from "./httpClient.js";

export async function listar() { return await get("/servicos"); }
export async function buscarPorId(id) { return await get(`/servicos/${id}`); }
export async function buscarPorCategoriaId(id) { return await post("/servicos/filtrar-por-id-da-categoria", { id }); }
export async function buscarPorCategoriaNome(nome) { return await post("/servicos/filtrar-por-nome-da-categoria", { nome }); }
export async function buscarPorTags(tags) { return await post("/servicos/filtrar-por-tags", { tags }); }
export async function buscarPorModalidadeAtendimento(modalidade) { return await post("/servicos/filtrar-por-modalidade-de-atendimento", { modalidade }); }
export async function buscarPorStatusPublicacao(statusPublicacao) { return await post("/servicos/filtrar-por-status-publicacao", { statusPublicacao }); }
export async function criar(dados) { return await post("/servicos", dados); }
export async function adicionarFeedback(id, feedback) { return await put(`/servicos/${id}/feedback`, feedback); }
export async function atualizar(id, dados) { return await put(`/servicos/${id}`, dados); }
export async function atualizarStatus(id, statusAtendimento) { return await put(`/servicos/${id}/status`, { statusAtendimento }); }
export async function atualizarPublicacao(id, statusPublicacao) { return await put(`/servicos/${id}/publicacao`, { statusPublicacao }); }
export async function remover(id) { return await del(`/servicos/${id}`); }

// Serviços do próprio usuário, em qualquer status de publicação
export async function listarMeusComoContratante() { return await get("/meus-servicos/contratante"); }
export async function listarMeusComoPrestador() { return await get("/meus-servicos/prestador"); }
export async function buscarMeu(id) { return await get(`/meus-servicos/${id}`); }
export async function editarFeedback(id, feedback) { return await put(`/servicos/${id}/feedback/edicao`, feedback); }
export async function buscarFeedback(id) { return await get(`/servicos/${id}/feedback`); }
export async function ocultarComentario(id, motivo) { return await put(`/servicos/${id}/feedback/moderacao`, { motivo }); }
