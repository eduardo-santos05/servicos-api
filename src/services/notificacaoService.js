import { enviarEmail, enderecoDoSite } from "../utils/enviarEmail.js";
import { emailNotificacao } from "../utils/modelosEmail.js";
import { buscarPorId as buscarUsuarioPorId } from "../repositories/usuarioRepository.js";
import {
    buscarPorUsuarioId,
    salvar,
    marcarComoLida,
    marcarTodasComoLidas,
    removerPorId
} from "../repositories/notificacaoRepository.js";
import { buscarPorId as buscarServicoPorId } from "../repositories/servicoRepository.js";
import { buscarPorId as buscarPrestadorPorId } from "../repositories/prestadorRepository.js";
import { buscarPorId as buscarContratantePorId } from "../repositories/contratanteRepository.js";

export async function listarNotificacoesDoUsuario(usuarioId) {
    return await buscarPorUsuarioId(usuarioId);
}

export async function marcarNotificacaoComoLida(id, usuarioId) {
    return await marcarComoLida(id, usuarioId);
}

export async function marcarTodasNotificacoesComoLidas(usuarioId) {
    const resultado = await marcarTodasComoLidas(usuarioId);
    return resultado.modifiedCount;
}

export async function removerNotificacao(id, usuarioId) {
    return await removerPorId(id, usuarioId);
}

export async function criarNotificacao(usuarioId, { titulo, texto, evento, link }, { novaSolicitacao = false } = {}) {
    const usuario = await buscarUsuarioPorId(usuarioId);

    if (!usuario) {
        return null;
    }

    const preferencias = usuario.preferencias ?? {};

    if (novaSolicitacao && preferencias.avisosSolicitacoes === false) {
        return null;
    }

    const notificacao = await salvar({ usuarioId, titulo, texto, evento, link });

    if (preferencias.avisosEmail !== false && usuario.email) {
        const destino = `${enderecoDoSite()}/${link || "pages/conta/notificacoes.html"}`;
        const email = emailNotificacao(titulo, texto, destino);
        await enviarEmail({ para: usuario.email, assunto: email.assunto, texto: email.texto, html: email.html });
    }

    return notificacao;
}

// Rotas que geram notificação quando terminam com sucesso (usado pelo middleware gerarNotificacoes)
const ROTA_SERVICOS = /^\/servicos\/?$/;
const ROTA_STATUS = /^\/servicos\/([^/]+)\/status\/?$/;
const ROTA_FEEDBACK = /^\/servicos\/([^/]+)\/feedback\/?$/;
const ROTA_VERIFICACAO = /^\/prestadores\/([^/]+)\/verificacao\/?$/;

const ROTA_CERTIFICACAO = /^\/prestadores\/([^/]+)\/certificacoes\/([^/]+)\/?$/;

export async function notificarEvento(metodo, caminho, usuarioId) {
    if (metodo === "PUT" && ROTA_CERTIFICACAO.test(caminho)) {
        const [, prestadorId, certificacaoId] = caminho.match(ROTA_CERTIFICACAO);
        const prestador = await buscarPrestadorPorId(prestadorId);
        const c = prestador?.certificacoes.id(certificacaoId);

        if (c) {
            const resultado = c.verificado ? "foi aprovada." : c.rejeitado ? `foi rejeitada: ${c.motivoRejeicao}` : "voltou para análise.";

            await criarNotificacao(prestador.usuarioId, {
                titulo: "Certificação analisada",
                texto: `A certificação "${c.nome}" ${resultado}`,
                evento: "Conta",
                link: "pages/prestador/perfil.html"
            });
        }

        return;
    }

    if (metodo === "PUT" && ROTA_VERIFICACAO.test(caminho)) {
        const prestador = await buscarPrestadorPorId(caminho.match(ROTA_VERIFICACAO)[1]);

        if (prestador) {
            await criarNotificacao(prestador.usuarioId, {
                titulo: "Verificação do perfil atualizada",
                texto: `A situação da verificação do seu perfil profissional agora é "${prestador.statusVerificacao}".`,
                evento: "Conta",
                link: "pages/prestador/perfil.html"
            });
        }

        return;
    }

    const servicoId = caminho.match(ROTA_STATUS)?.[1] ?? caminho.match(ROTA_FEEDBACK)?.[1];

    if (metodo !== "PUT" || !servicoId) {
        return;
    }

    const servico = await buscarServicoPorId(servicoId);

    if (!servico) {
        return;
    }

    const prestador = await buscarPrestadorPorId(servico.prestadorId);
    const contratante = await buscarContratantePorId(servico.contratanteId);

    if (ROTA_FEEDBACK.test(caminho)) {
        if (prestador) {
            await criarNotificacao(prestador.usuarioId, {
                titulo: "Nova avaliação recebida",
                texto: `O serviço "${servico.titulo}" recebeu uma avaliação.`,
                evento: "Avaliação",
                link: "pages/prestador/avaliacoes.html"
            });
        }

        return;
    }

    // Mudança de status: avisa a outra parte do serviço
    const foiOPrestador = prestador && String(prestador.usuarioId) === String(usuarioId);
    const destinatario = foiOPrestador ? contratante : prestador;

    if (!destinatario) {
        return;
    }

    const mensagens = {
        "Aceito": {
            titulo: "Solicitação aceita",
            texto: `A solicitação "${servico.titulo}" foi aceita.`,
            evento: "Solicitação",
            link: "pages/contratante/contratacoes.html"
        },
        "Concluído": {
            titulo: "Serviço concluído",
            texto: `"${servico.titulo}" foi concluído. Que tal avaliar?`,
            evento: "Avaliação",
            link: "pages/contratante/avaliacoes.html"
        },
        "Cancelado": {
            titulo: "Solicitação cancelada",
            texto: `A solicitação "${servico.titulo}" foi cancelada.`,
            evento: "Solicitação",
            link: foiOPrestador ? "pages/contratante/solicitacoes.html" : "pages/prestador/historico.html"
        }
    };

    const mensagem = mensagens[servico.statusAtendimento];

    if (mensagem) {
        await criarNotificacao(destinatario.usuarioId, mensagem);
    }
}

// POST /servicos: avisa o prestador que recebeu uma nova solicitação
export async function notificarNovaSolicitacao(servico) {
    // Serviço cadastrado pelo próprio prestador (catálogo): não há solicitação a avisar
    if (!servico?.prestadorId || !servico.contratanteId) {
        return;
    }

    const prestador = await buscarPrestadorPorId(servico.prestadorId);

    if (prestador) {
        await criarNotificacao(prestador.usuarioId, {
            titulo: "Nova solicitação recebida",
            texto: `Você recebeu a solicitação "${servico.titulo}".`,
            evento: "Solicitação",
            link: "pages/prestador/solicitacoes.html"
        }, { novaSolicitacao: true });
    }
}

export function ehRotaDeNovaSolicitacao(metodo, caminho) {
    return metodo === "POST" && ROTA_SERVICOS.test(caminho);
}
