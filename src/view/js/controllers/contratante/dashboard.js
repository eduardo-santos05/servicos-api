// Tela 6: dashboard do contratante
import { $, html, vazio } from "../../utils/dom.js";
import { esc, data, etiquetaStatus } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { animarContadores, indicador } from "../../components/contador.js";
import { cardPrestador } from "../../components/cardPrestador.js";
import * as contratanteService from "../../services/contratanteService.js";
import * as prestadorService from "../../services/prestadorService.js";
import * as servicoService from "../../services/servicoService.js";

const { usuario } = await iniciarPainel({ area: "contratante", pagina: "dashboard", titulo: "Início" });

$("#nome-usuario").textContent = usuario.nome.split(" ")[0];

const perfil = await contratanteService.buscarMeuPerfil();
const [servicos, prestadores] = await Promise.all([
    servicoService.listarDoContratante(perfil?._id),
    prestadorService.listarPrestadores().catch(() => [])
]);
const total = servicoService.contarPorStatus(servicos);
const nomes = Object.fromEntries(prestadores.map(p => [p._id, p.nomeExibicao]));

html($("#indicadores"), [
    indicador("caixa", servicos.length, "Solicitações enviadas", "azul"),
    indicador("maleta", (total["Aceito"] + total["Em andamento"]), "Contratações em andamento"),
    indicador("check", total["Concluído"], "Serviços concluídos"),
    indicador("relogio", total["Solicitado"], "Aguardando resposta", "ambar")
].join(""));
animarContadores();

if (servicos.length) {
    html($("#recentes"), servicos.slice(0, 4).map(s => `
        <a class="item" href="contratacao.html?id=${s._id}" style="color:inherit">
            <div>
                <strong>${esc(s.titulo)}</strong>
                <div class="item-meta"><span>${esc(nomes[s.prestadorId] ?? "Prestador")}</span><span>${data(s.criadoEm)}</span></div>
            </div>
            ${etiquetaStatus(s.statusAtendimento)}
        </a>`).join(""));
} else {
    vazio($("#recentes"), "Nenhuma solicitação enviada", "Encontre um profissional e faça a primeira solicitação.");
}

html($("#recomendados"), prestadorService.destaques(prestadores, 3).map(cardPrestador).join(""));
