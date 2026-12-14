import { get, post, put } from "./httpClient.js";

export async function recuperarSenha(email) { return await post("/recuperar-senha", { email }); }
export async function redefinirSenha(token, senha) { return await post("/redefinir-senha", { token, senha }); }
export async function alterarSenha(id, senhaAtual, novaSenha) { return await put(`/usuarios/${id}/senha`, { senhaAtual, novaSenha }); }
export async function buscarInativos() { return await post("/usuarios/inativos"); }
export async function atualizarSituacao(id, ativo) { return await put(`/usuarios/${id}/situacao`, { ativo }); }
export async function confirmarEmail(token) { return await post("/confirmar-email", { token }); }
export async function reenviarConfirmacao(email) { return await post("/reenviar-confirmacao", { email }); }
export async function inativarConta(id, senha) { return await put(`/usuarios/${id}/inativar`, { senha }); }
export async function solicitarExclusao(id, senha) { return await post(`/usuarios/${id}/exclusao`, { senha }); }

export async function buscarPreferencias() { return await get("/conta/preferencias"); }
export async function atualizarPreferencias(preferencias) { return await put("/conta/preferencias", preferencias); }
