// Tela 35: notificações  ->  GET /notificacoes, PUT /notificacoes/:id/lida, PUT /notificacoes/lidas
import { rota } from "../../config/api.js";
import { $, html, vazio } from "../../utils/dom.js";
import { esc, dataHora } from "../../utils/formatar.js";
import { iniciarPainel, avisoSemRota } from "../../components/painel.js";
import { toast, toastErro } from "../../components/toast.js";
import * as extrasService from "../../services/extrasService.js";

await iniciarPainel({ area: "conta", pagina: "notificacoes", titulo: "Notificações" });

const lista = $("#lista");

if (!extrasService.DISPONIVEL) {
    avisoSemRota($(".painel-main"));
}

async function desenhar(animar = false) {
    const notificacoes = [...await extrasService.listarNotificacoes()].sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm));

    $("#contagem").textContent = notificacoes.filter(n => !n.lida).length;

    if (!notificacoes.length) {
        return vazio(lista, "Nenhuma notificação", "Os avisos sobre solicitações e avaliações aparecem aqui.", "sino");
    }

    html(lista, notificacoes.map((n, i) => `
        <article class="item notificacao ${n.lida ? "" : "nao-lida"} ${animar && !n.lida ? "nova" : ""}" data-id="${n._id}" style="animation-delay:${i * 60}ms">
            <div class="notificacao-corpo">
                <span class="indicador-icone ${n.lida ? "azul" : ""}"><i data-icone="sino"></i></span>
                <div>
                    <div class="linha"><h3>${esc(n.titulo)}</h3><span class="etiqueta neutra">${esc(n.evento)}</span>${n.lida ? "" : '<span class="status aceito">Não lida</span>'}</div>
                    <p class="texto-suave" style="margin-top:4px">${esc(n.texto)}</p>
                    <span class="texto-pequeno">${dataHora(n.criadoEm)}</span>
                </div>
            </div>
            <div class="item-acoes">
                ${n.lida ? "" : '<button class="btn btn-p btn-contorno" data-ler>Marcar como lida</button>'}
                <a class="btn btn-p btn-primario" data-abrir href="${rota(n.link)}">Abrir</a>
                <button class="btn btn-p btn-contorno" data-remover aria-label="Remover notificação">Excluir</button>
            </div>
        </article>`).join(""));
}

lista.addEventListener("click", async evento => {
    const id = evento.target.closest("[data-id]")?.dataset.id;

    try {
        if (evento.target.closest("[data-ler]")) {
            await extrasService.marcarNotificacaoLida(id);
            await desenhar();
        }

        if (evento.target.closest("[data-remover]")) {
            await extrasService.removerNotificacao(id);
            await desenhar();
            toast("Notificação removida.", "sucesso");
        }

        // Abrir o conteúdo relacionado também marca como lida
        if (evento.target.closest("[data-abrir]") && extrasService.DISPONIVEL) {
            await extrasService.marcarNotificacaoLida(id);
        }
    } catch (erro) {
        toastErro(erro);
    }
});

$("#marcar-todas").addEventListener("click", async () => {
    try {
        await extrasService.marcarTodasLidas();
        await desenhar();
    } catch (erro) {
        toastErro(erro);
    }
});

await desenhar(true);
