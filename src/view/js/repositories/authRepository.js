import { post } from "./httpClient.js";

// POST /cadastro
export async function cadastrar(dados) {
    return await post("/cadastro", dados);
}

// POST /login
export async function login(email, senha) {
    return await post("/login", { email, senha });
}
