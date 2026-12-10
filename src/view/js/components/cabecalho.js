// Cabeçalho e rodapé das páginas públicas
import { CONFIG, rota } from "../config/api.js";
import { icone, hidratarIcones } from "../utils/icones.js";
import { iniciarAssistencia } from "./assistencia.js";
import { abrirPainelAcessibilidade } from "./acessibilidade.js";
import { obterToken, obterUsuario, areaInicial } from "../services/sessaoService.js";

export function logo() {
    return `<a class="logo" href="${rota("index.html")}"><span class="logo-marca">${icone("aperto", 20)}</span><span class="rotulo">${CONFIG.NOME_PLATAFORMA}</span></a>`;
}

export function faixaDemo() {
    if (CONFIG.MODO_DEMO && !document.querySelector(".faixa-demo")) {
        const faixa = document.createElement("div");
        faixa.className = "faixa-demo";
        faixa.textContent = "Modo demonstração: os dados são exemplos guardados neste navegador.";
        document.body.prepend(faixa);
    }
}

export function montarCabecalho({ claro = false } = {}) {
    const cabecalho = document.querySelector("#cabecalho");
    const logado = Boolean(obterToken());
    const atual = location.pathname;
    const link = (caminho, texto) => `<a href="${rota(caminho)}" class="${atual.endsWith(caminho.split("#")[0]) && !caminho.includes("#") ? "ativo" : ""}">${texto}</a>`;

    cabecalho.className = `cabecalho ${claro ? "claro" : "solido"}`;
    cabecalho.innerHTML = `
        <div class="container">
            ${logo()}
            <nav class="nav" aria-label="Principal">
                ${link("pages/publico/pesquisa.html", "Encontrar profissionais")}
                ${link("index.html#categorias", "Categorias")}
                ${link("index.html#como-funciona", "Como funciona")}
                ${link("index.html#profissionais", "Seja um prestador")}
                ${link("pages/publico/ajuda.html", "Ajuda")}
            </nav>
            <div class="cabecalho-acoes">
                ${logado
                    ? `<a class="btn btn-primario" href="${rota(areaInicial(obterUsuario()))}">Meu painel</a>`
                    : `<a class="btn btn-contorno" href="${rota("pages/publico/login.html")}">Entrar</a>
                       <a class="btn btn-primario" href="${rota("pages/publico/cadastro.html")}">Cadastre-se</a>`}
            </div>
        </div>`;

    // Mudança suave de cor e sombra ao rolar a página
    const aoRolar = () => cabecalho.classList.toggle("rolado", window.scrollY > 12);
    window.addEventListener("scroll", aoRolar, { passive: true });
    aoRolar();

    montarRodape();
    hidratarIcones();
    iniciarAssistencia();
}

function montarRodape() {
    const rodape = document.querySelector("#rodape");

    if (!rodape) {
        return;
    }

    rodape.className = "rodape";
    rodape.innerHTML = `
        <div class="container">
            <div class="rodape-grade">
                <div>
                    ${logo()}
                    <p class="mt" style="font-size:14px;max-width:300px">Plataforma que conecta contratantes a prestadores de serviço verificados.</p>
                </div>
                <div>
                    <h4>Institucional</h4>
                    <ul>
                        <li><a href="${rota("index.html#como-funciona")}">Como funciona</a></li>
                        <li><a href="${rota("index.html#categorias")}">Categorias</a></li>
                        <li><a href="${rota("pages/publico/ajuda.html")}">Central de ajuda</a></li>
                        <li><a href="#" id="rodape-acessibilidade" aria-haspopup="dialog">Acessibilidade</a></li>
                    </ul>
                </div>
                <div>
                    <h4>Links úteis</h4>
                    <ul>
                        <li><a href="${rota("pages/publico/pesquisa.html")}">Encontrar profissionais</a></li>
                        <li><a href="${rota("pages/publico/cadastro.html")}">Criar conta</a></li>
                        <li><a href="${rota("pages/publico/login.html")}">Entrar</a></li>
                    </ul>
                </div>
                <div>
                    <h4>Contato</h4>
                    <ul>
                        <li>encontreservicos.contato@gmail.com</li>
                        <li>Segunda a sexta, 9h às 18h</li>
                    </ul>
                </div>
            </div>
            <div class="rodape-fim">© ${new Date().getFullYear()} ${CONFIG.NOME_PLATAFORMA}. Todos os direitos reservados.</div>
        </div>`;

    rodape.querySelector("#rodape-acessibilidade").addEventListener("click", evento => {
        evento.preventDefault();
        abrirPainelAcessibilidade();
    });
}