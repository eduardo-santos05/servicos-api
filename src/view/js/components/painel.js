// Estrutura das áreas autenticadas: sidebar recolhível, barra superior e proteção de acesso
import { rota } from "../config/api.js";
import { icone, hidratarIcones } from "../utils/icones.js";
import { esc } from "../utils/formatar.js";
import { avatar } from "../utils/dom.js";
import { autenticar, somenteAdmin, exigirPerfil } from "../middlewares/autenticar.js";
import { encerrarSessao, temPerfil } from "../services/sessaoService.js";
import { listarNotificacoes, buscarPreferenciasConta, salvarPreferenciasConta } from "../services/extrasService.js";
import { logo, faixaDemo } from "./cabecalho.js";
import { toast } from "./toast.js";
import { iniciarAssistencia } from "./assistencia.js";
import { abrirAjudaDaTela } from "./ajuda.js";

const MENUS = {
    contratante: {
        titulo: "Área do contratante",
        itens: [
            ["dashboard", "Início", "inicio"],
            ["encontrar", "Encontrar profissionais", "busca"],
            ["solicitacoes", "Minhas solicitações", "caixa"],
            ["contratacoes", "Minhas contratações", "maleta"],
            ["avaliacoes", "Avaliações", "estrela"],
            ["perfil", "Meu perfil", "usuario"]
        ]
    },
    prestador: {
        titulo: "Área do prestador",
        itens: [
            ["dashboard", "Início", "inicio"],
            ["solicitacoes", "Solicitações recebidas", "caixa"],
            ["atendimentos", "Atendimentos", "prancheta"],
            ["servicos", "Meus serviços", "maleta"],
            ["historico", "Histórico", "relogio"],
            ["avaliacoes", "Avaliações recebidas", "estrela"],
            ["perfil", "Perfil profissional", "usuario"],
            ["portfolio", "Portfólio", "imagem"],
            ["disponibilidade", "Disponibilidade", "calendario"]
        ]
    },
    admin: {
        titulo: "Administração",
        itens: [
            ["dashboard", "Indicadores", "grafico"],
            ["usuarios", "Usuários", "usuarios"],
            ["prestadores", "Prestadores", "escudo"],
            ["certificacoes", "Certificações", "check"],
            ["contratantes", "Contratantes", "usuario"],
            ["servicos", "Serviços", "maleta"],
            ["atendimentos", "Atendimentos", "prancheta"],
            ["categorias", "Categorias", "etiqueta"],
            ["denuncias", "Denúncias", "bandeira"]
        ]
    }
};

function itemMenu(caminho, texto, nomeIcone, ativo) {
    return `<a href="${rota(caminho)}" class="${ativo ? "ativo" : ""}" title="${texto}">${icone(nomeIcone)}<span class="rotulo">${texto}</span></a>`;
}

// area: contratante | prestador | admin | conta      pagina: nome do arquivo sem .html
export async function iniciarPainel({ area, pagina, titulo, exigePerfil = true }) {
    const usuario = await autenticar();

    if (area === "admin") {
        await somenteAdmin(usuario);
    } else if (area !== "conta" && exigePerfil) {
        await exigirPerfil(usuario, area);
    }

    // Telas compartilhadas (conta) mantêm o menu da última área visitada
    let areaMenu = area;

    if (area === "conta") {
        areaMenu = localStorage.getItem("areaAtual");

        if (!MENUS[areaMenu] || (areaMenu === "admin" && !temPerfil(usuario, "admin"))) {
            areaMenu = temPerfil(usuario, "admin") ? "admin" : temPerfil(usuario, "prestador") ? "prestador" : "contratante";
        }
    } else {
        localStorage.setItem("areaAtual", area);
    }

    const menu = MENUS[areaMenu];
    const outras = [];

    if (areaMenu !== "contratante" && !temPerfil(usuario, "admin")) {
        outras.push(itemMenu("pages/contratante/dashboard.html", temPerfil(usuario, "contratante") ? "Ir para contratante" : "Quero contratar", "seta"));
    }

    if (areaMenu !== "prestador" && !temPerfil(usuario, "admin")) {
        outras.push(itemMenu("pages/prestador/dashboard.html", temPerfil(usuario, "prestador") ? "Ir para prestador" : "Quero ser prestador", "seta"));
    }

    document.querySelector("#sidebar").innerHTML = `
        <div class="sidebar-interno">
        ${logo()}
        <div class="sidebar-area">${menu.titulo}</div>
        <nav aria-label="${menu.titulo}">
            ${menu.itens.map(([arquivo, texto, nomeIcone]) => itemMenu(`pages/${areaMenu}/${arquivo}.html`, texto, nomeIcone, area === areaMenu && pagina === arquivo)).join("")}
            <div class="sidebar-area" style="padding-left:10px">Conta</div>
            ${itemMenu("pages/conta/notificacoes.html", "Notificações", "sino", area === "conta" && pagina === "notificacoes")}
            ${itemMenu("pages/conta/denuncias.html", "Minhas denúncias", "bandeira", area === "conta" && pagina === "denuncias")}
            ${itemMenu("pages/conta/configuracoes.html", "Configurações", "config", area === "conta" && pagina === "configuracoes")}
            ${itemMenu("pages/publico/ajuda.html", "Central de ajuda", "ajuda", false)}
            ${outras.join("")}
        </nav>
        <div class="sidebar-fim"><a href="#" id="sair">${icone("sair")}<span class="rotulo">Sair</span></a></div>
        </div>`;

    document.querySelector("#topbar").innerHTML = `
        <button class="btn btn-fantasma btn-icone" id="alternar-sidebar" aria-label="Expandir ou recolher o menu">${icone("menu")}</button>
        <h1>${esc(titulo)}</h1>
        <button class="btn btn-fantasma btn-icone" id="ajuda-topbar" type="button" aria-label="Ajuda desta tela" title="Ajuda (F1)">${icone("ajuda")}</button>
        <a class="btn btn-fantasma btn-icone sino" id="sino" href="${rota("pages/conta/notificacoes.html")}" aria-label="Notificações">${icone("sino")}</a>
        <a class="topbar-usuario" href="${rota("pages/conta/configuracoes.html")}">${avatar(usuario.nome, usuario.fotoPerfilUrl, "p")}<span>${esc(usuario.nome)}</span></a>`;

    // Sidebar: aplica a preferência sincronizada com a conta
    try {
        const preferencias = await buscarPreferenciasConta();
        localStorage.setItem("sidebarRecolhida", preferencias.sidebarRecolhida ? "1" : "0");
        document.body.classList.toggle("sidebar-recolhida", Boolean(preferencias.sidebarRecolhida));
    } catch {
        document.body.classList.toggle("sidebar-recolhida", localStorage.getItem("sidebarRecolhida") === "1");
    }

    document.querySelector("#alternar-sidebar").addEventListener("click", () => {
        if (window.matchMedia("(max-width: 960px)").matches) {
            document.body.classList.toggle("sidebar-aberta");
        } else {
            const recolhida = document.body.classList.toggle("sidebar-recolhida");
            localStorage.setItem("sidebarRecolhida", recolhida ? "1" : "0");
            buscarPreferenciasConta().then(preferencias => salvarPreferenciasConta({ ...preferencias, sidebarRecolhida: recolhida }))
                .catch(erro => {
                    document.body.classList.toggle("sidebar-recolhida", !recolhida);
                    localStorage.setItem("sidebarRecolhida", !recolhida ? "1" : "0");
                    toast(erro.message || "Não foi possível salvar a preferência.", "erro");
                });
        }
    });

    document.querySelector("#sair").addEventListener("click", evento => {
        evento.preventDefault();
        encerrarSessao();
        location.href = rota("index.html");
    });

    // Sino: pequena animação quando há notificações não lidas
    listarNotificacoes().then(notificacoes => {
        const naoLidas = notificacoes.filter(n => !n.lida).length;

        if (naoLidas) {
            const sino = document.querySelector("#sino");
            sino.insertAdjacentHTML("beforeend", `<span class="sino-contador">${naoLidas}</span>`);
            setTimeout(() => sino.classList.add("novo"), 500);
        }
    }).catch(() => {});

    document.querySelector("#ajuda-topbar").addEventListener("click", () => abrirAjudaDaTela(`${area}/${pagina}`));

    faixaDemoNoPainel();
    hidratarIcones();
    iniciarAssistencia();

    // Aviso deixado pelo login (conta reativada ou exclusão cancelada)
    const avisoLogin = sessionStorage.getItem("avisoLogin");

    if (avisoLogin) {
        sessionStorage.removeItem("avisoLogin");
        toast(avisoLogin, "sucesso");
    }

    return { usuario };
}

function faixaDemoNoPainel() {
    faixaDemo();
    const faixa = document.querySelector("body > .faixa-demo");

    // No painel a faixa fica dentro da coluna de conteúdo
    if (faixa) {
        document.querySelector(".painel-conteudo").prepend(faixa);
    }
}

export function avisoSemRota(elemento) {
    elemento.insertAdjacentHTML("afterbegin", `<div class="aviso alerta">${icone("bandeira", 18)}<span>Esta tela está pronta, mas a API ainda não possui rota para estes dados. Ative o modo demonstração para ver exemplos.</span></div>`);
}
