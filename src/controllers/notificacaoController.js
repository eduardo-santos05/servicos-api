import {
    listarNotificacoesDoUsuario,
    marcarNotificacaoComoLida,
    marcarTodasNotificacoesComoLidas,
    removerNotificacao
} from "../services/notificacaoService.js";

// Controller: recebe req e res, chama o service e responde
// Cada usuário só enxerga e altera as próprias notificações

// GET /notificacoes: 200
export async function listar(req, res) {
    try {
        res.send(await listarNotificacoesDoUsuario(req.usuario.id));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// PUT /notificacoes/:id/lida: 200, 404 ou 400
export async function marcarComoLida(req, res) {
    try {
        let notificacao = await marcarNotificacaoComoLida(req.params.id, req.usuario.id);

        if (!notificacao) {
            return res.status(404).send({ erro: "Notificação não encontrada" });
        }

        res.send(notificacao);
    } catch (erro) {
        // _id com formato errado
        res.status(400).send({ erro: erro.message });
    }
}

// PUT /notificacoes/lidas: 200
export async function marcarTodasComoLidas(req, res) {
    try {
        let total = await marcarTodasNotificacoesComoLidas(req.usuario.id);
        res.send({ mensagem: "Notificações marcadas como lidas", total });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// DELETE: 200, 404 ou 400
export async function remover(req, res) {
    try {
        let notificacao = await removerNotificacao(req.params.id, req.usuario.id);

        if (!notificacao) {
            return res.status(404).send({ erro: "Notificação não encontrada" });
        }

        res.send({ mensagem: "Notificação removida" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
