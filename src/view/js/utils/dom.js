// Atalhos de manipulação do DOM
import { hidratarIcones, icone } from "./icones.js";
import { esc } from "./formatar.js";

export const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
export const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

export function html(elemento, conteudo) {
    elemento.innerHTML = conteudo;
    hidratarIcones(elemento);
    return elemento;
}

export function carregando(elemento, texto = "Carregando...") {
    elemento.innerHTML = `<div class="carregando">${esc(texto)}</div>`;
}

export function vazio(elemento, titulo, texto = "", nomeIcone = "caixa") {
    elemento.innerHTML = `<div class="vazio entrar">${icone(nomeIcone, 34)}<strong>${esc(titulo)}</strong>${esc(texto)}</div>`;
}

// Lê os campos de um formulário como objeto simples { nome: valor }
export function dadosFormulario(form) {
    const dados = {};

    new FormData(form).forEach((valor, chave) => {
        dados[chave] = typeof valor === "string" ? valor.trim() : valor;
    });

    return dados;
}

export function preencherFormulario(form, dados) {
    Object.entries(dados).forEach(([chave, valor]) => {
        const campo = form.elements[chave];

        if (campo && valor !== undefined && valor !== null) {
            campo.value = valor;
        }
    });
}

// Desabilita o botão enquanto a ação assíncrona acontece
export async function comBotaoOcupado(botao, acao) {
    const original = botao.innerHTML;
    botao.disabled = true;
    botao.innerHTML = "Aguarde...";

    try {
        return await acao();
    } finally {
        botao.disabled = false;
        botao.innerHTML = original;
    }
}

export function avatar(nome, url, tamanho = "") {
    const iniciais = String(nome ?? "?").trim().split(/\s+/).map(p => p[0]).filter(Boolean);
    const texto = ((iniciais[0] ?? "?") + (iniciais.length > 1 ? iniciais.at(-1) : "")).toUpperCase();

    if (url) {
        return `<img class="avatar ${tamanho}" src="${esc(url)}" alt="Foto de ${esc(nome)}">`;
    }

    return `<span class="avatar ${tamanho}" aria-hidden="true">${esc(texto)}</span>`;
}
