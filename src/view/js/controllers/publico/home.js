// Tela 1: página inicial
import { rota } from "../../config/api.js";
import { $, html, vazio } from "../../utils/dom.js";
import { esc } from "../../utils/formatar.js";
import { montarCabecalho, faixaDemo } from "../../components/cabecalho.js";
import { cardPrestador } from "../../components/cardPrestador.js";
import * as prestadorService from "../../services/prestadorService.js";

const ICONES_CATEGORIA = {
    "Elétrica": "raio", "Hidráulica": "gota", "Limpeza": "brilho", "Pintura": "pincel",
    "Reformas": "ferramenta", "Tecnologia": "computador", "Jardinagem": "folha", "Aulas particulares": "livro"
};

montarCabecalho({ claro: true });
faixaDemo();
document.querySelector(".faixa-demo")?.classList.add("oculto");

$("#form-busca").addEventListener("submit", evento => {
    evento.preventDefault();
    location.href = rota(`pages/publico/pesquisa.html?q=${encodeURIComponent($("#busca").value.trim())}`);
});

async function carregar() {
    let prestadores = [];

    try {
        prestadores = await prestadorService.listarPrestadores();
    } catch {
        prestadores = [];
    }

    const categorias = prestadorService.listarCategorias(prestadores);
    const nomes = categorias.length ? categorias : Object.keys(ICONES_CATEGORIA);

    html($("#lista-categorias"), nomes.slice(0, 8).map(nome => `
        <a class="cartao cartao-clicavel categoria" href="${rota(`pages/publico/pesquisa.html?categoria=${encodeURIComponent(nome)}`)}">
            <i data-icone="${ICONES_CATEGORIA[nome] ?? "maleta"}"></i>${esc(nome)}
        </a>`).join(""));

    const destaques = prestadorService.destaques(prestadores, 4);

    if (destaques.length) {
        html($("#lista-destaques"), destaques.map(cardPrestador).join(""));
    } else {
        $("#lista-destaques").className = "";
        vazio($("#lista-destaques"), "Ainda não há profissionais em destaque", "Os prestadores verificados aparecem aqui.", "usuarios");
    }
}

carregar();
