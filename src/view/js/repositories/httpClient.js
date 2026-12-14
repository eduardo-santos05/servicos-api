// Repository base: a ÚNICA camada do front end que fala com a API (fetch)
import { CONFIG, rota } from "../config/api.js";

export class ErroApi extends Error {
    constructor(mensagem, status, codigo) {
        super(mensagem);
        this.status = status;
        this.codigo = codigo;
    }
}

function tratarResposta(status, corpo, caminho, semRedirecionar = false) {
    if (status >= 200 && status < 300) {
        return corpo;
    }

    // A API responde erros com a chave "erro" (controllers) ou "error" (middlewares de validação)
    const mensagem = corpo?.erro ?? corpo?.error ?? "Não foi possível concluir a operação";

    if (status === 401 && !caminho.startsWith("/login")) {
        localStorage.removeItem(CONFIG.CHAVE_TOKEN);
        localStorage.removeItem(CONFIG.CHAVE_USUARIO);

        // Páginas públicas (ex.: cabeçalho da home) só tratam a sessão como encerrada, sem mandar ao login
        if (!semRedirecionar) {
            location.replace(rota("pages/publico/login.html"));
        }
    }

    throw new ErroApi(mensagem, status, corpo?.codigo);
}

export async function requisicao(metodo, caminho, corpo, { semRedirecionar = false } = {}) {
    const token = localStorage.getItem(CONFIG.CHAVE_TOKEN);

    if (CONFIG.MODO_DEMO) {
        const { responderDemo } = await import("../mocks/servidorDemo.js");
        const resposta = await responderDemo(metodo, caminho, corpo ?? {}, token);
        return tratarResposta(resposta.status, resposta.corpo, caminho, semRedirecionar);
    }

    const headers = {};

    if (corpo !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let resposta;

    try {
        resposta = await fetch(CONFIG.API_BASE_URL + caminho, {
            method: metodo,
            headers,
            body: corpo !== undefined ? JSON.stringify(corpo) : undefined
        });
    } catch {
        throw new ErroApi("Não foi possível conectar à API. Verifique se o servidor está em execução.", 0);
    }

    const dados = await resposta.json().catch(() => null);

    return tratarResposta(resposta.status, dados, caminho, semRedirecionar);
}

export const get = (caminho, opcoes) => requisicao("GET", caminho, undefined, opcoes);
export const post = (caminho, corpo = {}) => requisicao("POST", caminho, corpo);
export const put = (caminho, corpo = {}) => requisicao("PUT", caminho, corpo);
export const del = (caminho) => requisicao("DELETE", caminho);
