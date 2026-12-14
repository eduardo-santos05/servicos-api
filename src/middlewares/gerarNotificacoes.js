import { notificarEvento, notificarNovaSolicitacao, ehRotaDeNovaSolicitacao } from "../services/notificacaoService.js";

// Middleware de notificações: depois que uma rota de serviço ou de verificação
// responde com sucesso, cria a notificação para a outra pessoa envolvida.
// Funciona "por fora" das rotas, sem alterar controllers e services existentes.
export function gerarNotificacoes(req, res, next) {
    const enviar = res.send;
    let corpo;

    // Guarda o primeiro conteúdo enviado, inclusive quando o Express já o serializou como JSON
    res.send = function (dados) {
        if (corpo === undefined) {
            if (typeof dados === "string") {
                try {
                    corpo = JSON.parse(dados);
                } catch {
                    corpo = dados;
                }
            } else {
                corpo = dados;
            }
        }

        return enviar.call(this, dados);
    };

    res.on("finish", async () => {
        if (res.statusCode < 200 || res.statusCode >= 300 || !req.usuario) {
            return;
        }

        const caminho = req.originalUrl.split("?")[0];

        try {
            if (ehRotaDeNovaSolicitacao(req.method, caminho)) {
                await notificarNovaSolicitacao(corpo);
            } else {
                await notificarEvento(req.method, caminho, req.usuario.id);
            }
        } catch (erro) {
            // Uma falha ao notificar nunca deve afetar a resposta da rota
            console.error("Não foi possível gerar a notificação:", erro.message);
        }
    });

    next();
}
