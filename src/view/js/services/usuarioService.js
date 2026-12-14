import * as usuarioRepository from "../repositories/usuarioRepository.js";
import * as contaRepository from "../repositories/contaRepository.js";
import { atualizarUsuarioDaSessao } from "./sessaoService.js";

async function listaOuVazio(consulta) {
    try {
        return await consulta();
    } catch (erro) {
        if (erro.status === 404) {
            return [];
        }
        throw erro;
    }
}

// As listagens da API já informam nome, e-mail, perfis e situação (ativo) de cada conta
export async function listarUsuarios({ perfil = "", situacao = "" } = {}) {
    if (perfil) {
        const usuarios = await listaOuVazio(() => usuarioRepository.buscarPorPerfil(perfil));
        return situacao ? usuarios.filter(u => (u.ativo !== false) === (situacao === "ativos")) : usuarios;
    }

    if (situacao === "ativos") {
        return await listaOuVazio(() => usuarioRepository.buscarAtivos());
    }

    if (situacao === "inativos") {
        return await listaOuVazio(() => contaRepository.buscarInativos());
    }

    return await usuarioRepository.listar();
}

// Trocar o e-mail exige a senha atual; o novo e-mail só passa a valer quando o link enviado a ele for confirmado.
// Devolve { usuario, emailPendente, mensagem }.
export async function atualizarMinhaConta(id, { nome, email, senhaAtual }) {
    const dados = { nome, email };

    if (senhaAtual) {
        dados.senhaAtual = senhaAtual;
    }

    const resposta = await usuarioRepository.atualizar(id, dados);
    const usuario = await atualizarUsuarioDaSessao();

    return { usuario, emailPendente: resposta?.emailPendente ?? null, mensagem: resposta?.mensagem };
}

export async function removerUsuario(id) {
    return await usuarioRepository.remover(id);
}
