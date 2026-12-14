// Tela 27: gerenciamento de prestadores  ->  GET /prestadores, filtros, PUT /prestadores/:id/verificacao, DELETE /prestadores/:id
import { $, avatar } from "../../utils/dom.js";
import { esc, rotulo, opcoes, cidadeEstado, etiquetaStatus } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { iniciarTabela, botaoAcao } from "../../components/tabela.js";
import { abrirModal, confirmar } from "../../components/modal.js";
import { estrelas } from "../../components/estrelas.js";
import { urlPerfilPrestador } from "../../components/cardPrestador.js";
import { toast, toastErro } from "../../components/toast.js";
import * as prestadorService from "../../services/prestadorService.js";

await iniciarPainel({ area: "admin", pagina: "prestadores", titulo: "Prestadores" });

const todos = await prestadorService.listarPrestadores().catch(() => []);

$("#categoria").innerHTML += prestadorService.listarCategorias(todos).map(c => `<option>${esc(c)}</option>`).join("");
$("#statusVerificacao").innerHTML += opcoes("statusVerificacao");

const tabela = iniciarTabela({
    // Usa as rotas de filtro da API quando há categoria ou tipo de pessoa
    carregar: async (f) => {
        if (f.categoria) {
            return await prestadorService.listarPorCategoriaNome(f.categoria);
        }

        return f.tipoPessoa ? await prestadorService.listarPorTipoPessoa(f.tipoPessoa) : await prestadorService.listarPrestadores();
    },
    // A API devolve todos os prestadores; o status de verificação é filtrado aqui
    filtrar: (p, f) => (!f.tipoPessoa || p.tipoPessoa === f.tipoPessoa) && (!f.statusVerificacao || p.statusVerificacao === f.statusVerificacao)
        && [p.nomeExibicao, ...(p.especialidades ?? [])].join(" ").toLowerCase().includes(f.texto.toLowerCase()),
    vazioTitulo: "Nenhum prestador encontrado",
    linha: (p) => `
        <tr data-id="${p._id}">
            <td><div class="linha" style="flex-wrap:nowrap">${avatar(p.nomeExibicao, p.fotoPerfilUrl, "p")}<strong>${esc(p.nomeExibicao)}</strong></div></td>
            <td>${(p.categorias ?? []).map(c => `<span class="etiqueta verde">${esc(c.nome)}</span>`).join(" ")}</td>
            <td>${rotulo("tipoPessoa", p.tipoPessoa)}</td>
            <td>${esc(cidadeEstado(p.endereco))}</td>
            <td>${estrelas(p.metricas?.mediaAvaliacoes ?? 0, p.metricas?.totalAvaliacoes ?? 0)}</td>
            <td>${etiquetaStatus(p.statusVerificacao ?? "pendente", "statusVerificacao")}</td>
            <td><div class="acoes">
                <a class="btn btn-p btn-fantasma" href="${urlPerfilPrestador(p._id)}" target="_blank" rel="noopener" title="Consultar perfil" aria-label="Consultar perfil"><i data-icone="olho" data-tamanho="16"></i></a>
                ${botaoAcao("verificacao", "escudo", "Atualizar verificação")}
                ${botaoAcao("remover", "lixeira", "Remover prestador")}
            </div></td>
        </tr>`
});

async function atualizarVerificacao(id, statusVerificacao) {
    try {
        await prestadorService.atualizarVerificacao(id, statusVerificacao);
        toast(`Verificação atualizada para "${rotulo("statusVerificacao", statusVerificacao)}".`, "sucesso");
        tabela.recarregar();
        return true;
    } catch (erro) {
        toastErro(erro);
        return false;
    }
}

tabela.aoAgir(async (acao, prestador) => {
    if (acao === "verificacao") {
        abrirModal({
            titulo: "Status de verificação",
            conteudo: `
                <p class="texto-suave">${esc(prestador.nomeExibicao)}</p>
                <div class="campo mt"><label for="m-status">Novo status</label><select id="m-status" required>${opcoes("statusVerificacao", "verificado")}</select></div>
                <p class="texto-pequeno mt">Status atual: ${rotulo("statusVerificacao", prestador.statusVerificacao)}. Prestadores fora do status "Verificado" aparecem como não verificados, mas podem publicar serviços e receber solicitações. Só os rejeitados ficam impedidos.</p>`,
            acoes: [
                { texto: "Cancelar" },
                { texto: "Atualizar", classe: "btn-primario", aoClicar: (modal) => atualizarVerificacao(prestador._id, modal.querySelector("#m-status").value) }
            ]
        });
    }

    if (acao === "remover" && await confirmar("Remover prestador?", `${prestador.nomeExibicao} será removido.`, { textoConfirmar: "Remover", perigo: true })) {
        try {
            await prestadorService.removerPrestador(prestador._id);
            toast("Prestador removido.", "sucesso");
            tabela.recarregar();
        } catch (erro) {
            toastErro(erro);
        }
    }
});