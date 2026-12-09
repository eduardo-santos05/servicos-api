import {
    listarMeusServicosComoContratante,
    listarMeusServicosComoPrestador,
    buscarMeuServico
} from "../services/meusServicosService.js";

// Controller: recebe req e res, chama o service e responde

// GET /meus-servicos/contratante: 200, 404 ou 400
export async function listarComoContratante(req, res) {
    try {
        res.send(await listarMeusServicosComoContratante(req.usuario.id));
    } catch (erro) {
        const status = erro.message === "Perfil de contratante não encontrado" ? 404 : 400;
        res.status(status).send({ erro: erro.message });
    }
}

// GET /meus-servicos/prestador: 200, 404 ou 400
export async function listarComoPrestador(req, res) {
    try {
        res.send(await listarMeusServicosComoPrestador(req.usuario.id));
    } catch (erro) {
        const status = erro.message === "Perfil de prestador não encontrado" ? 404 : 400;
        res.status(status).send({ erro: erro.message });
    }
}

// GET /meus-servicos/:id: 200, 403, 404 ou 400
export async function buscarPorId(req, res) {
    try {
        let servico = await buscarMeuServico(req.params.id, req.usuario.id);

        if (!servico) {
            return res.status(404).send({ erro: "Serviço não encontrado" });
        }

        res.send(servico);
    } catch (erro) {
        const status = erro.message === "Você não participa deste serviço" ? 403 : 400;
        res.status(status).send({ erro: erro.message });
    }
}
