// Notificações, categorias, denúncias, senha e situação da conta.
// Com a API real cada função chama a sua rota (pelos repositories);
// no modo demonstração usa os dados de exemplo guardados no navegador.
import { CONFIG } from "../config/api.js";
import * as notificacaoRepository from "../repositories/notificacaoRepository.js";
import * as categoriaRepository from "../repositories/categoriaRepository.js";
import * as denunciaRepository from "../repositories/denunciaRepository.js";
import * as contaRepository from "../repositories/contaRepository.js";
import { obterUsuario, atualizarToken } from "./sessaoService.js";

// Todas as telas desta camada já possuem rota na API
export const DISPONIVEL = true;

const DEMO = CONFIG.MODO_DEMO;

async function demo() {
    return await import("../mocks/servidorDemo.js");
}

async function lerDemo(colecao) {
    return (await demo()).lerDemo()[colecao] ?? [];
}

async function alterarDemo(funcao) {
    return (await demo()).gravarDemo(funcao);
}

/* Notificações: GET /notificacoes, PUT /notificacoes/:id/lida, PUT /notificacoes/lidas */
export async function listarNotificacoes() {
    return DEMO ? await lerDemo("notificacoes") : await notificacaoRepository.listar();
}

export async function marcarNotificacaoLida(id) {
    return DEMO ? await alterarDemo(d => { d.notificacoes.find(n => n._id === id).lida = true; }) : await notificacaoRepository.marcarComoLida(id);
}

export async function marcarTodasLidas() {
    return DEMO ? await alterarDemo(d => { d.notificacoes.forEach(n => { n.lida = true; }); }) : await notificacaoRepository.marcarTodasComoLidas();
}

export async function removerNotificacao(id) {
    return DEMO ? await alterarDemo(d => { d.notificacoes = d.notificacoes.filter(n => n._id !== id); }) : await notificacaoRepository.remover(id);
}

/* Categorias: GET /categorias/todas, POST /categorias, PUT /categorias/:id, PUT /categorias/:id/situacao */
export async function listarCategorias() {
    return DEMO ? await lerDemo("categorias") : await categoriaRepository.listarTodas();
}

// GET /categorias: somente as ativas, usadas na escolha do prestador
export async function listarCategoriasAtivas() {
    return DEMO ? (await lerDemo("categorias")).filter(c => c.ativo) : await categoriaRepository.listar();
}

export async function salvarCategoria(categoria) {
    if (DEMO) {
        return await alterarDemo(d => {
            const atual = d.categorias.find(c => c._id === categoria._id);

            if (atual) {
                Object.assign(atual, categoria);
            } else {
                d.categorias.push({ _id: "cat" + Date.now(), ativo: true, ...categoria });
            }
        });
    }

    const dados = { nome: categoria.nome, descricao: categoria.descricao ?? "" };

    return categoria._id ? await categoriaRepository.atualizar(categoria._id, dados) : await categoriaRepository.criar(dados);
}

export async function alternarCategoria(id) {
    if (DEMO) {
        return await alterarDemo(d => {
            const categoria = d.categorias.find(c => c._id === id);
            categoria.ativo = !categoria.ativo;
        });
    }

    const categoria = await categoriaRepository.buscarPorId(id);

    return await categoriaRepository.atualizarSituacao(id, !categoria.ativo);
}

/* Denúncias (administração): GET /denuncias, PUT /denuncias/:id/providencia */
export async function listarDenuncias() {
    return DEMO ? await lerDemo("denuncias") : await denunciaRepository.listar();
}

export async function buscarDenuncia(id) {
    return DEMO ? (await lerDemo("denuncias")).find(d => d._id === id) : await denunciaRepository.buscarPorId(id);
}

export async function buscarDenunciasPorStatus(status) {
    return DEMO ? (await lerDemo("denuncias")).filter(d => d.status === status) : await denunciaRepository.buscarPorStatus(status);
}

export async function registrarProvidencia(id, providencia) {
    return DEMO
        ? await alterarDemo(d => { Object.assign(d.denuncias.find(x => x._id === id), { providencia, status: "Resolvida" }); })
        : await denunciaRepository.registrarProvidencia(id, providencia);
}

/* Denúncias do próprio usuário: GET /denuncias/minhas, POST /denuncias */
export async function listarMinhasDenuncias() {
    if (DEMO) {
        const usuario = obterUsuario();
        return (await lerDemo("denuncias")).filter(x => x.denuncianteId === usuario?._id);
    }

    return await denunciaRepository.listarMinhas();
}

export async function registrarDenuncia({ denunciado, descricao, servicoId }) {
    const dados = { denunciado, descricao };

    if (servicoId) {
        dados.servicoId = servicoId;
    }

    if (DEMO) {
        const usuario = obterUsuario();

        return await alterarDemo(d => {
            d.denuncias.unshift({ _id: "d" + Date.now(), denuncianteId: usuario._id, denunciante: usuario.nome, servicoId: null, ...dados, status: "Aberta", providencia: "", criadoEm: new Date().toISOString() });
        });
    }

    return await denunciaRepository.criar(dados);
}

/* Situação da conta: PUT /usuarios/:id/situacao */
export async function alterarSituacaoUsuario(id, ativo) {
    return DEMO ? await alterarDemo(d => { d.usuarios.find(u => u._id === id).ativo = ativo; }) : await contaRepository.atualizarSituacao(id, ativo);
}

/* Senha: POST /recuperar-senha, POST /redefinir-senha, PUT /usuarios/:id/senha */
export async function solicitarRecuperacaoSenha(email) {
    return DEMO ? email : await contaRepository.recuperarSenha(email);
}

// O token chega no endereço da página: redefinir-senha.html?token=...
export async function redefinirSenha(novaSenha) {
    if (DEMO) {
        return Boolean(novaSenha);
    }

    const token = new URLSearchParams(location.search).get("token");

    if (!token) {
        throw new Error("Abra esta página pelo link de redefinição recebido. Se ele expirou, peça um novo em \"Recuperar senha\".");
    }

    return await contaRepository.redefinirSenha(token, novaSenha);
}

export async function alterarSenha(senhaAtual, novaSenha) {
    return DEMO ? Boolean(senhaAtual && novaSenha) : await trocarSenhaNaApi(senhaAtual, novaSenha);
}

// A troca de senha encerra as outras sessões; a API devolve um token novo para esta continuar
async function trocarSenhaNaApi(senhaAtual, novaSenha) {
    const resposta = await contaRepository.alterarSenha(obterUsuario()._id, senhaAtual, novaSenha);
    atualizarToken(resposta?.token);
    return resposta;
}

// Requisitos de senha aplicados também pela API
export function requisitosSenha(senha) {
    return [
        { texto: "Pelo menos 8 caracteres", ok: senha.length >= 8 },
        { texto: "Pelo menos uma letra maiúscula", ok: /\p{Lu}/u.test(senha) },
        { texto: "Pelo menos um número", ok: /\p{N}/u.test(senha) },
        { texto: "Pelo menos um caractere especial", ok: /[^\p{L}\p{N}\s]/u.test(senha) }
    ];
}

/* Confirmação de e-mail: POST /confirmar-email, POST /reenviar-confirmacao */
export async function confirmarEmail() {
    if (DEMO) {
        return true;
    }

    const token = new URLSearchParams(location.search).get("token");

    if (!token) {
        throw new Error("Abra esta página pelo link de confirmação recebido por e-mail.");
    }

    return await contaRepository.confirmarEmail(token);
}

export async function reenviarConfirmacao(email) {
    return DEMO ? email : await contaRepository.reenviarConfirmacao(email);
}

/* Conta do próprio usuário: PUT /usuarios/:id/inativar, POST /usuarios/:id/exclusao */
export async function inativarMinhaConta(senha) {
    const usuario = obterUsuario();

    return DEMO ? await alterarDemo(d => { d.usuarios.find(u => u._id === usuario._id).ativo = false; }) : await contaRepository.inativarConta(usuario._id, senha);
}

export async function solicitarExclusaoDaConta(senha) {
    const usuario = obterUsuario();

    return DEMO ? await alterarDemo(d => { d.usuarios.find(u => u._id === usuario._id).ativo = false; }) : await contaRepository.solicitarExclusao(usuario._id, senha);
}

/* Preferências da conta: GET /conta/preferencias, PUT /conta/preferencias */
export async function buscarPreferenciasConta() {
    if (DEMO) {
        const usuario = obterUsuario();
        return JSON.parse(localStorage.getItem(`preferenciasConta:${usuario?._id}`) || "null") ?? {
            avisosEmail: false,
            avisosSolicitacoes: true,
            sidebarRecolhida: false
        };
    }

    return await contaRepository.buscarPreferencias();
}

export async function salvarPreferenciasConta(preferencias) {
    if (DEMO) {
        const usuario = obterUsuario();
        localStorage.setItem(`preferenciasConta:${usuario?._id}`, JSON.stringify(preferencias));
        return preferencias;
    }

    return await contaRepository.atualizarPreferencias(preferencias);
}
