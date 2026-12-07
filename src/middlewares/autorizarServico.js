import Servico from "../models/Servico.js";
import Prestador from "../models/Prestador.js";
import Contratante from "../models/Contratante.js";

export async function autorizarContratanteDoServico(req, res, next) {
    try {
        const servico = await Servico.findOne({ _id: req.params.id, ativo: true });

        if (!servico) {
            return res.status(404).send({ erro: "Serviço não encontrado" });
        }

        const perfil = await Contratante.findOne({ _id: servico.contratanteId, usuarioId: req.usuario.id, ativo: true });

        if (!perfil) {
            return res.status(403).send({ erro: "Você não tem permissão para acessar este serviço" });
        }

        req.servico = servico;
        next();
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function autorizarPrestadorDoServico(req, res, next) {
    try {
        const servico = await Servico.findOne({ _id: req.params.id, ativo: true });

        if (!servico) {
            return res.status(404).send({ erro: "Serviço não encontrado" });
        }

        const perfil = await Prestador.findOne({ _id: servico.prestadorId, usuarioId: req.usuario.id, ativo: true });

        if (!perfil) {
            return res.status(403).send({ erro: "Você não tem permissão para acessar este serviço" });
        }

        req.servico = servico;
        next();
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}