// Service de sessão: guarda o token JWT e o usuário devolvidos por POST /login
import { CONFIG } from "../config/api.js";
import * as authRepository from "../repositories/authRepository.js";
import * as usuarioRepository from "../repositories/usuarioRepository.js";

export function obterToken() {
    return localStorage.getItem(CONFIG.CHAVE_TOKEN);
}

export function obterUsuario() {
    try {
        return JSON.parse(localStorage.getItem(CONFIG.CHAVE_USUARIO));
    } catch {
        return null;
    }
}

// Guarda o token novo que a API devolve quando a sessão antiga é substituída (ex.: depois de trocar a senha)
export function atualizarToken(token) {
    if (token) {
        localStorage.setItem(CONFIG.CHAVE_TOKEN, token);
    }
}

function salvarUsuario(usuario) {
    localStorage.setItem(CONFIG.CHAVE_USUARIO, JSON.stringify(usuario));
}

export function encerrarSessao() {
    localStorage.removeItem(CONFIG.CHAVE_TOKEN);
    localStorage.removeItem(CONFIG.CHAVE_USUARIO);
    localStorage.removeItem("areaAtual");
}

export async function entrar(email, senha) {
    return guardarSessao(await authRepository.login(email, senha));
}

// Login ou cadastro com a conta Google; devolve também se a conta acabou de ser criada
export async function entrarComGoogle(credencial) {
    const resposta = await authRepository.loginGoogle(credencial);
    return { usuario: guardarSessao(resposta), novo: Boolean(resposta.novo) };
}

export async function obterClienteGoogle() {
    try {
        return (await authRepository.configGoogle())?.clienteId ?? null;
    } catch {
        return null;
    }
}

function guardarSessao({ usuario, token, aviso }) {
    localStorage.setItem(CONFIG.CHAVE_TOKEN, token);
    salvarUsuario(usuario);

    // Aviso de conta reativada ou exclusão cancelada, exibido na próxima tela
    if (aviso) {
        sessionStorage.setItem("avisoLogin", aviso);
    }

    return usuario;
}

export async function cadastrar({ nome, email, senha }) {
    return await authRepository.cadastrar({ nome, email, senha });
}

// Atualiza os dados (e os perfis) do usuário logado: GET /usuarios/meu-perfil
// Com { silencioso: true } (páginas públicas), uma sessão recusada pela API só é encerrada: não redireciona ao
// login e devolve null. Qualquer outra falha (ex.: sem conexão) mantém a sessão como está e também devolve null.
export async function atualizarUsuarioDaSessao({ silencioso = false } = {}) {
    try {
        const usuario = await usuarioRepository.buscarMeuPerfil({ semRedirecionar: silencioso });
        salvarUsuario(usuario);
        return usuario;
    } catch (erro) {
        if (silencioso) {
            return null;
        }

        throw erro;
    }
}

// O token é um JWT: confere o vencimento sem chamar a API (o servidor continua sendo quem decide)
export function sessaoExpirada() {
    const token = obterToken();

    if (!token) {
        return false;
    }

    try {
        const corpo = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        return Boolean(corpo.exp) && corpo.exp * 1000 <= Date.now();
    } catch {
        return false;
    }
}

export function temPerfil(usuario, perfil) {
    return Boolean(usuario?.perfis?.includes(perfil));
}

// Página inicial de cada usuário após o login
export function areaInicial(usuario) {
    if (temPerfil(usuario, "admin")) {
        return "pages/admin/dashboard.html";
    }

    const pretendido = localStorage.getItem("perfilPretendido");

    if (temPerfil(usuario, "prestador") && (!temPerfil(usuario, "contratante") || pretendido === "prestador")) {
        return "pages/prestador/dashboard.html";
    }

    if (temPerfil(usuario, "contratante")) {
        return "pages/contratante/dashboard.html";
    }

    // Conta recém-criada: ainda precisa completar o perfil escolhido no cadastro
    return pretendido === "prestador" ? "pages/prestador/perfil.html" : "pages/contratante/perfil.html";
}
