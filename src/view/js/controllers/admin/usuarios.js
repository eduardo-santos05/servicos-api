// Tela 26: gerenciamento de usuários  ->  GET /usuarios, POST /usuarios/ativos, POST /usuarios/inativos, POST /usuarios/buscar-por-perfil, DELETE /usuarios/:id
import { esc, data, rotulo, etiquetaStatus } from "../../utils/formatar.js";
import { avatar } from "../../utils/dom.js";
import { iniciarPainel } from "../../components/painel.js";
import { iniciarTabela, botaoAcao } from "../../components/tabela.js";
import { abrirModal, confirmar } from "../../components/modal.js";
import { toast, toastErro } from "../../components/toast.js";
import * as usuarioService from "../../services/usuarioService.js";
import { alterarSituacaoUsuario } from "../../services/extrasService.js";

await iniciarPainel({ area: "admin", pagina: "usuarios", titulo: "Usuários" });

// A listagem informa e-mail, perfis e situação; ativar e desativar usam PUT /usuarios/:id/situacao
const situacao = (u) => u.ativo === false ? "Inativo" : "Ativo";
const perfis = (u) => (u.perfis ?? []).map(p => `<span class="etiqueta neutra">${rotulo("perfis", p)}</span>`).join(" ") || '<span class="texto-pequeno">Sem perfil</span>';

const tabela = iniciarTabela({
    carregar: (f) => usuarioService.listarUsuarios({ perfil: f.perfil, situacao: f.situacao }),
    filtrar: (u, f) => `${u.nome} ${u.email ?? ""}`.toLowerCase().includes(f.texto.toLowerCase()),
    vazioTitulo: "Nenhum usuário encontrado",
    linha: (u) => `
        <tr data-id="${u._id}">
            <td><div class="linha" style="flex-wrap:nowrap">${avatar(u.nome, u.fotoPerfilUrl, "p")}<strong>${esc(u.nome)}</strong></div></td>
            <td>${esc(u.email ?? "—")}</td>
            <td>${perfis(u)}</td>
            <td>${etiquetaStatus(situacao(u))}</td>
            <td><div class="acoes">
                ${botaoAcao("ver", "olho", "Visualizar informações")}
                ${botaoAcao("situacao", "cadeado", "Ativar ou desativar")}
                ${botaoAcao("remover", "lixeira", "Remover conta")}
            </div></td>
        </tr>`
});

tabela.aoAgir(async (acao, usuario) => {
    try {
        if (acao === "ver") {
            abrirModal({
                titulo: "Informações do usuário",
                conteudo: `<dl class="definicoes">
                    <div><dt>Nome</dt><dd>${esc(usuario.nome)}</dd></div>
                    <div><dt>E-mail</dt><dd>${esc(usuario.email ?? "—")}</dd></div>
                    <div><dt>Perfis</dt><dd>${perfis(usuario)}</dd></div>
                    <div><dt>Cadastro</dt><dd>${data(usuario.criadoEm)}</dd></div>
                    <div><dt>Identificador</dt><dd>${esc(usuario._id)}</dd></div>
                    <div><dt>Situação</dt><dd>${situacao(usuario)}</dd></div>
                </dl>`,
                acoes: [{ texto: "Fechar" }]
            });
        }

        if (acao === "situacao" && await confirmar("Alterar situação?", `A conta de ${usuario.nome} será ${usuario.ativo === false ? "ativada" : "desativada"}.`)) {
            await alterarSituacaoUsuario(usuario._id, usuario.ativo === false);
            usuario.ativo = usuario.ativo === false;
            tabela.desenhar();
            toast("Situação atualizada.", "sucesso");
        }

        if (acao === "remover" && await confirmar("Remover conta?", `A conta de ${usuario.nome} será removida.`, { textoConfirmar: "Remover", perigo: true })) {
            await usuarioService.removerUsuario(usuario._id);
            toast("Usuário removido.", "sucesso");
            tabela.recarregar();
        }
    } catch (erro) {
        toastErro(erro);
    }
});
