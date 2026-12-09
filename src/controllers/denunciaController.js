import {
    listarDenuncias,
    buscarDenunciaPorId,
    buscarDenunciasPorStatus,
    listarDenunciasDoUsuario,
    criarDenuncia,
    registrarProvidenciaDenuncia
} from "../services/denunciaService.js";

// Controller: recebe req e res, chama o service e responde

// GET /denuncias: todas (200)
export async function listar(req, res) {
    try {
        res.send(await listarDenuncias());
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// GET /denuncias/minhas: as registradas pelo usuário logado (200)
export async function listarMinhas(req, res) {
    try {
        res.send(await listarDenunciasDoUsuario(req.usuario.id));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// GET por id: 200, 404 ou 400
export async function buscarPorId(req, res) {
    try {
        let denuncia = await buscarDenunciaPorId(req.params.id);

        if (!denuncia) {
            return res.status(404).send({ erro: "Denúncia não encontrada" });
        }

        res.send(denuncia);
    } catch (erro) {
        // _id com formato errado
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorStatus(req, res) {
    try {
        let denuncias = await buscarDenunciasPorStatus(req.body.status);

        if (denuncias.length === 0) {
            return res.status(404).send({ erro: "Não há denúncias cadastradas para o filtro informado" });
        }

        res.send(denuncias);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// POST: 201 ou 400
export async function criar(req, res) {
    try {
        let denuncia = await criarDenuncia(req.body, req.usuario);
        res.status(201).send(denuncia);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// PUT /denuncias/:id/providencia: 200, 404 ou 400
export async function registrarProvidencia(req, res) {
    try {
        let denuncia = await registrarProvidenciaDenuncia(req.params.id, req.body.providencia);

        if (!denuncia) {
            return res.status(404).send({ erro: "Denúncia não encontrada" });
        }

        res.send(denuncia);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
