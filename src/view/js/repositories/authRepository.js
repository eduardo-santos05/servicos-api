import { get, post } from "./httpClient.js";

// POST /cadastro
export async function cadastrar(dados) {
    return await post("/cadastro", dados);
}

// POST /login
export async function login(email, senha) {
    return await post("/login", { email, senha });
}

// POST /login/google
export async function loginGoogle(credencial) {
    return await post("/login/google", { credencial });
}

// GET /config/google
export async function configGoogle() {
    return await get("/config/google");
}
