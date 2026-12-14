// Tela 14: dashboard do prestador
import { $, html, vazio } from "../../utils/dom.js";
import { esc, data, rotulo, etiquetaStatus } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { animarContadores, indicador } from "../../components/contador.js";
import { nomeDaParte } from "../../components/listaServicos.js";
import * as prestadorService from "../../services/prestadorService.js";
import * as servicoService from "../../services/servicoService.js";
import * as contratanteService from "../../services/contratanteService.js";

const { usuario } = await iniciarPainel({ area: "prestador", pagina: "dashboard", titulo: "Início" });

$("#nome-usuario").textContent = usuario.nome.split(" ")[0];

const perfil = await prestadorService.buscarMeuPerfil();
// Os indicadores consideram os atendimentos (serviços solicitados por contratantes), não o catálogo
const servicos = servicoService.somenteAtendimentos(await servicoService.listarDoPrestador(perfil?._id));
const total = servicoService.contarPorStatus(servicos);

if (perfil && perfil.statusVerificacao !== "verificado") {
    $("#status-verificacao").textContent = rotulo("statusVerificacao", perfil.statusVerificacao).toLowerCase();
    // Só prestadores rejeitados ficam impedidos de publicar serviços e receber solicitações
    if (perfil.statusVerificacao === "rejeitado") {
        $("#aviso-detalhe").textContent = "Por isso, você não pode publicar serviços nem receber solicitações.";
    }

    $("#aviso-verificacao").classList.remove("oculto");
}

html($("#indicadores"), [
    indicador("caixa", total["Solicitado"], "Solicitações recebidas", "ambar"),
    indicador("prancheta", (total["Aceito"] + total["Em andamento"]), "Atendimentos em andamento", "azul"),
    indicador("check", total["Concluído"], "Serviços concluídos"),
    indicador("estrela", perfil?.metricas?.mediaAvaliacoes ?? 0, "Média de avaliações", "", 1)
].join(""));
animarContadores();

const proximos = servicos.filter(s => ["Aceito", "Em andamento"].includes(s.statusAtendimento)).slice(0, 5);
const nomes = await contratanteService.mapaDeNomes(proximos);

if (proximos.length) {
    html($("#proximos"), proximos.map(s => `
        <a class="item" href="solicitacao.html?id=${s._id}" style="color:inherit">
            <div>
                <strong>${esc(s.titulo)}</strong>
                <div class="item-meta"><span>${esc(nomeDaParte(s, "prestador", nomes))}</span><span>${rotulo("modalidadeAtendimento", s.modalidadeAtendimento)}</span><span>Aceito em ${data(s.atualizadoEm)}</span></div>
            </div>
            ${etiquetaStatus(s.statusAtendimento)}
        </a>`).join(""));
} else {
    vazio($("#proximos"), "Nenhum atendimento em andamento", "Aceite uma solicitação para iniciar um atendimento.", "prancheta");
}