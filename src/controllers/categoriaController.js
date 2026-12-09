import {
    listarCategorias,
    listarTodasCategorias,
    buscarCategoriaPorId,
    criarCategoria,
    atualizarCategoria,
    atualizarSituacaoCategoria,
    removerCategoria
} from "../services/categoriaService.js";

// Controller: recebe req e res, chama o service e responde

// GET /categorias: somente as ativas (200)
export async function listar(req, res) {
    try {
        res.send(await listarCategorias());
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// GET /categorias/todas: ativas e inativas (200)
export async function listarTodas(req, res) {
    try {
        res.send(await listarTodasCategorias());
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// GET por id: 200, 404 ou 400
export async function buscarPorId(req, res) {
    try {
        let categoria = await buscarCategoriaPorId(req.params.id);

        if (!categoria) {
            return res.status(404).send({ erro: "Categoria não encontrada" });
        }

        res.send(categoria);
    } catch (erro) {
        // _id com formato errado
        res.status(400).send({ erro: erro.message });
    }
}

// POST: 201 ou 400
export async function criar(req, res) {
    try {
        let categoria = await criarCategoria(req.body);
        res.status(201).send(categoria);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// PUT: 200, 404 ou 400
export async function atualizar(req, res) {
    try {
        let categoria = await atualizarCategoria(req.params.id, req.body);

        if (!categoria) {
            return res.status(404).send({ erro: "Categoria não encontrada" });
        }

        res.send(categoria);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// PUT /categorias/:id/situacao: 200, 404 ou 400
export async function atualizarSituacao(req, res) {
    try {
        let categoria = await atualizarSituacaoCategoria(req.params.id, req.body.ativo);

        if (!categoria) {
            return res.status(404).send({ erro: "Categoria não encontrada" });
        }

        res.send(categoria);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// DELETE: 200, 404 ou 400
export async function remover(req, res) {
    try {
        let categoria = await removerCategoria(req.params.id);

        if (!categoria) {
            return res.status(404).send({ erro: "Categoria não encontrada" });
        }

        res.send({ mensagem: "Categoria removida" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
