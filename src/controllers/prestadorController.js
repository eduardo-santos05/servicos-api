import {
    listarPrestadores,
    buscarPrestadorPorId,
    buscarPrestadorDoUsuario,
    buscarPrestadoresAtivos,
    buscarPrestadoresPorTipoPessoa,
    buscarPrestadoresPorCategoriaId,
    buscarPrestadoresPorCategoriaNome,
    criarPrestador,
    atualizarPrestador,
    atualizarVerificacaoPrestador,
    removerPrestador,
    listarAvaliacoesDoPrestador
} from "../services/prestadorService.js";
import { formatarPrestadorPublico, formatarMeuPerfil } from "../utils/formatarRespostas.js";

// Controller: recebe req e res, chama o service e responde

// GET avaliações públicas: 200, 404 ou 400
export async function listarAvaliacoes(req, res) {
    try {
        const avaliacoes = await listarAvaliacoesDoPrestador(req.params.id);

        if (!avaliacoes) {
            return res.status(404).send({ erro: "Prestador não encontrado" });
        }

        res.send(avaliacoes);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// GET: lista todos (200)
// async: necessário para usar o await dentro da função
export async function listar(req, res) {
    try {
        let prestadores = await listarPrestadores();
        res.send(prestadores.map(formatarPrestadorPublico));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// GET por id: 200, 404 ou 400
export async function buscarPorId(req, res) {
    try {
        let prestador = await buscarPrestadorPorId(req.params.id);

        if (!prestador) {
            return res.status(404).send({ erro: "Prestador não encontrado" });
        }

        res.send(formatarPrestadorPublico(prestador));
    } catch (erro) {
        // _id com formato errado
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarMeuPerfil(req, res) {
    try {
        let prestador = await buscarPrestadorDoUsuario(req.usuario.id);

        if (!prestador) {
            return res.status(404).send({ erro: "Perfil de prestador não encontrado" });
        }

        res.send(formatarMeuPerfil(prestador));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarAtivos(req, res) {
    try {
        let prestadores = await buscarPrestadoresAtivos();

        if (prestadores.length === 0) {
            return res.status(404).send({ erro: "Não há prestadores cadastrados para o filtro informado" });
        }

        res.send(prestadores.map(formatarPrestadorPublico));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorTipoPessoa(req, res) {
    try {
        let prestadores = await buscarPrestadoresPorTipoPessoa(req.body.tipoPessoa);

        if (prestadores.length === 0) {
            return res.status(404).send({ erro: "Não há prestadores cadastrados para o filtro informado" });
        }

        res.send(prestadores.map(formatarPrestadorPublico));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorCategoriaId(req, res) {
    try {
        let prestadores = await buscarPrestadoresPorCategoriaId(req.body.id);

        if (prestadores.length === 0) {
            return res.status(404).send({ erro: "Não há prestadores cadastrados para o filtro informado" });
        }

        res.send(prestadores.map(formatarPrestadorPublico));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorCategoriaNome(req, res) {
    try {
        let prestadores = await buscarPrestadoresPorCategoriaNome(req.body.nome);

        if (prestadores.length === 0) {
            return res.status(404).send({ erro: "Não há prestadores cadastrados para o filtro informado" });
        }

        res.send(prestadores.map(formatarPrestadorPublico));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// POST: 201 ou 400
export async function criar(req, res) {
    try {
        const dados = { ...req.body, usuarioId: req.usuario.id };
        let prestador = await criarPrestador(dados);
        res.status(201).send(prestador);
    } catch (erro) {
        // Erro de validação do Schema (ou de uma regra do service)
        res.status(400).send({ erro: erro.message });
    }
}

// PUT: 200, 404 ou 400
export async function atualizar(req, res) {
    try {
        let prestador = await atualizarPrestador(req.params.id, req.usuario.id, req.body);

        if (!prestador) {
            return res.status(404).send({ erro: "Prestador não encontrado" });
        }

        res.send({ mensagem: "Prestador atualizado" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function atualizarVerificacao(req, res) {
    try {
        let prestador = await atualizarVerificacaoPrestador(req.params.id, req.body.statusVerificacao);

        if (!prestador) {
            return res.status(404).send({ erro: "Prestador não encontrado" });
        }

        res.send({ mensagem: "Verificação atualizada", statusVerificacao: prestador.statusVerificacao });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// DELETE: 200, 404 ou 400
export async function remover(req, res) {
    try {

        let prestador = await removerPrestador(req.params.id);

        if (!prestador) {
            return res.status(404).send({ erro: "Prestador não encontrado" });
        }

        res.send({ mensagem: "Prestador removido" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
