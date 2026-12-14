// Cabeçalho e rodapé das páginas públicas
import { CONFIG, rota } from "../config/api.js";
import { icone, hidratarIcones } from "../utils/icones.js";
import { iniciarAssistencia } from "./assistencia.js";
import { abrirPainelAcessibilidade } from "./acessibilidade.js";
import { avatar } from "../utils/dom.js";
import { esc } from "../utils/formatar.js";
import { obterToken, obterUsuario, areaInicial, encerrarSessao, sessaoExpirada, atualizarUsuarioDaSessao, temPerfil } from "../services/sessaoService.js";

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

// Conta logada: foto + primeiro nome abrem um menu (como na maioria dos sites). Sem login: Entrar e Cadastre-se.
function acoesDoCabecalho() {
    if (!obterToken()) {
        return `<a class="btn btn-contorno" href="${rota("pages/publico/login.html")}">Entrar</a>
                <a class="btn btn-primario" href="${rota("pages/publico/cadastro.html")}">Cadastre-se</a>`;
    }

    const usuario = obterUsuario() ?? {};
    const nome = usuario.nome?.trim() || "Minha conta";
    const primeiroNome = nome.split(/\s+/)[0];
    const painel = areaInicial(usuario);
    // Administrador não tem perfil de contratante/prestador para editar
    const perfil = temPerfil(usuario, "admin") ? null : painel.includes("prestador") ? "pages/prestador/perfil.html" : "pages/contratante/perfil.html";

    return `
        <div class="menu-conta">
            <button type="button" class="menu-conta-botao" id="menu-conta-botao" aria-haspopup="menu" aria-expanded="false" aria-controls="menu-conta-lista" aria-label="Menu da conta de ${esc(nome)}">
                ${avatar(nome, usuario.fotoPerfilUrl, "p")}
                <span class="menu-conta-nome">${esc(primeiroNome)}</span>
                ${icone("baixo", 16)}
            </button>
            <div class="menu-conta-lista oculto" id="menu-conta-lista" role="menu" aria-labelledby="menu-conta-botao">
                <div class="menu-conta-quem">
                    <strong>${esc(nome)}</strong>
                    ${usuario.email ? `<small>${esc(usuario.email)}</small>` : ""}
                </div>
                <a role="menuitem" href="${rota(painel)}">${icone("inicio", 18)}<span>Meu painel</span></a>
                ${perfil ? `<a role="menuitem" href="${rota(perfil)}">${icone("usuario", 18)}<span>Meu perfil</span></a>` : ""}
                <a role="menuitem" href="${rota("pages/conta/configuracoes.html")}">${icone("config", 18)}<span>Configurações</span></a>
                <button type="button" role="menuitem" id="menu-conta-sair">${icone("sair", 18)}<span>Sair</span></button>
            </div>
        </div>`;
}

// Abre e fecha o menu da conta (clique fora, Esc, setas e Tab) e trata o "Sair"
function ligarMenuDaConta(cabecalho) {
    const botao = cabecalho.querySelector("#menu-conta-botao");
    const lista = cabecalho.querySelector("#menu-conta-lista");

    if (!botao || !lista) {
        return;
    }

    const itens = () => [...lista.querySelectorAll("[role=menuitem]")];

    function abrir(focarPrimeiro = false) {
        lista.classList.remove("oculto");
        botao.setAttribute("aria-expanded", "true");

        if (focarPrimeiro) {
            itens()[0]?.focus();
        }
    }

    function fechar(devolverFoco = false) {
        lista.classList.add("oculto");
        botao.setAttribute("aria-expanded", "false");

        if (devolverFoco) {
            botao.focus();
        }
    }

    botao.addEventListener("click", () => (lista.classList.contains("oculto") ? abrir() : fechar()));

    botao.addEventListener("keydown", evento => {
        if (evento.key === "ArrowDown") {
            evento.preventDefault();
            abrir(true);
        }
    });

    lista.addEventListener("keydown", evento => {
        const todos = itens();
        const posicao = todos.indexOf(document.activeElement);

        if (evento.key === "Escape") {
            evento.preventDefault();
            fechar(true);
        } else if (evento.key === "ArrowDown") {
            evento.preventDefault();
            todos[(posicao + 1) % todos.length].focus();
        } else if (evento.key === "ArrowUp") {
            evento.preventDefault();
            todos[(posicao - 1 + todos.length) % todos.length].focus();
        } else if (evento.key === "Tab") {
            fechar();
        }
    });

    cabecalho.querySelector("#menu-conta-sair").addEventListener("click", () => {
        encerrarSessao();
        location.href = rota("index.html");
    });
}

export function montarCabecalho({ claro = false } = {}) {
    const cabecalho = document.querySelector("#cabecalho");
    const atual = location.pathname;
    const link = (caminho, texto) => `<a href="${rota(caminho)}" class="${atual.endsWith(caminho.split("#")[0]) && !caminho.includes("#") ? "ativo" : ""}">${texto}</a>`;

    // Token vencido: trata como visitante em vez de mostrar uma conta que a API vai recusar
    if (sessaoExpirada()) {
        encerrarSessao();
    }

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
            <div class="cabecalho-acoes" id="cabecalho-acoes">${acoesDoCabecalho()}</div>
        </div>`;

    function desenharAcoes() {
        document.querySelector("#cabecalho-acoes").innerHTML = acoesDoCabecalho();
        hidratarIcones(cabecalho);
        ligarMenuDaConta(cabecalho);
    }

    ligarMenuDaConta(cabecalho);

    // Clique fora do menu aberto fecha (um único ouvinte, mesmo que o menu seja redesenhado)
    document.addEventListener("click", evento => {
        const lista = cabecalho.querySelector("#menu-conta-lista");

        if (lista && !lista.classList.contains("oculto") && !evento.target.closest(".menu-conta")) {
            lista.classList.add("oculto");
            cabecalho.querySelector("#menu-conta-botao").setAttribute("aria-expanded", "false");
        }
    });

    // Foto, nome e perfis podem ter mudado desde o último acesso: atualiza em segundo plano e redesenha o menu.
    // Se a API recusar a sessão, ela já foi encerrada e o cabeçalho volta a mostrar Entrar e Cadastre-se.
    if (obterToken()) {
        atualizarUsuarioDaSessao({ silencioso: true }).then(usuario => {
            if (usuario || !obterToken()) {
                const aberto = cabecalho.querySelector("#menu-conta-lista:not(.oculto)");

                if (!aberto) {
                    desenharAcoes();
                }
            }
        });
    }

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
                        ${obterToken()
                            ? `<li><a href="${rota(areaInicial(obterUsuario()))}">Meu painel</a></li>`
                            : `<li><a href="${rota("pages/publico/cadastro.html")}">Criar conta</a></li>
                        <li><a href="${rota("pages/publico/login.html")}">Entrar</a></li>`}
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
