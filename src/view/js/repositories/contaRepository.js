import { post, put } from "./httpClient.js";

export async function recuperarSenha(email) { return await post("/recuperar-senha", { email }); }
export async function redefinirSenha(token, senha) { return await post("/redefinir-senha", { token, senha }); }
export async function alterarSenha(id, senhaAtual, novaSenha) { return await put(`/usuarios/${id}/senha`, { senhaAtual, novaSenha }); }
export async function buscarInativos() { return await post("/usuarios/inativos"); }
export async function atualizarSituacao(id, ativo) { return await put(`/usuarios/${id}/situacao`, { ativo }); }
