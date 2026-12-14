import {
    listarServicos,
    buscarServicoPorId,
    buscarServicosPorCategoriaId,
    buscarServicosPorCategoriaNome,
    buscarServicosPorTags,
    buscarServicosPorModalidadeAtendimento,
    buscarServicosPorStatusPublicacao,
    criarServico,
    adicionarFeedbackServico,
    editarFeedbackServico,
    buscarFeedbackServico,
    ocultarComentarioServico,
    atualizarServico,
    atualizarStatusServico,
    atualizarPublicacaoServico,
    removerServico,
    listarAtendimentosAdministracao,
    intervirAtendimento
} from "../services/servicoService.js";

// Controller: recebe req e res, chama o service e responde

// GET: lista todos (200)
// async: necessário para usar o await dentro da função
export async function listar(req, res) {
    let servicos = await listarServicos();
    res.send(servicos);
}

// GET por id: 200, 404 ou 400
export async function buscarPorId(req, res) {
    try {
        let servico = await buscarServicoPorId(req.params.id);

        if (servico === null || !servico.ativo || servico.statusPublicacao !== "ativo") {
            return res.status(404).send({ erro: "Serviço não encontrado" });
        }

        res.send(servico);
    } catch (erro) {
        // _id com formato errado
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorCategoriaId(req, res) {
    try {
        let servicos = await buscarServicosPorCategoriaId(req.body.id);

        if (servicos.length === 0) {
            return res.status(404).send({ erro: "Não há serviços cadastrados para o filtro informado" });
        }

        res.send(servicos);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorCategoriaNome(req, res) {
    try {
        let servicos = await buscarServicosPorCategoriaNome(req.body.nome);

        if (servicos.length === 0) {
            return res.status(404).send({ erro: "Não há serviços cadastrados para o filtro informado" });
        }

        res.send(servicos);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorTags(req, res) {
    try {
        let servicos = await buscarServicosPorTags(req.body.tags);

        if (servicos.length === 0) {
            return res.status(404).send({ erro: "Não há serviços cadastrados para o filtro informado" });
        }

        res.send(servicos);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorModalidadeAtendimento(req, res) {
    try {
        let servicos = await buscarServicosPorModalidadeAtendimento(req.body.modalidade);

        if (servicos.length === 0) {
            return res.status(404).send({ erro: "Não há serviços cadastrados para o filtro informado" });
        }

        res.send(servicos);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorStatusPublicacao(req, res) {
    try {
        let servicos = await buscarServicosPorStatusPublicacao(req.body.statusPublicacao);

        if (servicos.length === 0) {
            return res.status(404).send({ erro: "Não há serviços cadastrados para o filtro informado" });
        }

        res.send(servicos);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// POST: 201 ou 400
export async function criar(req, res) {
    try {
        const dados = { ...req.body };

        delete dados.contratanteId;

        const servico = await criarServico(dados, req.usuario.id);

        res.status(201).send(servico);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function adicionarFeedback(req, res) {
    try {
        const servico = await adicionarFeedbackServico(req.params.id, req.body);

        if (!servico) {
            return res.status(404).send({ erro: "Serviço não encontrado" });
        }

        res.status(200).send(servico);
    } catch (erro) {
        res.status(400).send({
            erro: erro.message
        });
    }
}

// PUT: 200, 404 ou 400
export async function atualizar(req, res) {
    try {
        let servico = await atualizarServico(req.params.id, req.body);

        if (servico === null) {
            return res.status(404).send({ erro: "Serviço não encontrado" });
        }

        res.send({ mensagem: "Serviço atualizado" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// DELETE: 200, 404 ou 400
export async function remover(req, res) {
    try {
        const resultado = await removerServico(req.params.id, { peloAdmin: req.remocaoPeloAdmin === true });

        if (resultado.inativado) {
            return res.status(200).send({ mensagem: "Serviço inativado com sucesso", servico: resultado.servico });
        }

        res.status(200).send({ mensagem: "Serviço removido permanentemente" });
    } catch (erro) {
        const status = erro.message === "Serviço não encontrado" ? 404 : 400;
        res.status(status).send({ erro: erro.message });
    }
}
export async function atualizarStatus(req, res) {
    try {
        const servico = await atualizarStatusServico(req.params.id, req.body.statusAtendimento, req.usuario.id);
        res.status(200).send(servico);
    } catch (erro) {
        let status = 400;

        if (erro.message === "Serviço não encontrado") {
            status = 404;
        } else if (erro.message === "Você não participa deste serviço") {
            status = 403;
        }

        res.status(status).send({ erro: erro.message });
    }
}

export async function atualizarPublicacao(req, res) {
    try {
        const servico = await atualizarPublicacaoServico(req.params.id, req.body.statusPublicacao);
        res.status(200).send(servico);
    } catch (erro) {
        const status = erro.message === "Serviço não encontrado" ? 404 : 400;
        res.status(status).send({ erro: erro.message });
    }
}

export async function listarAtendimentosAdmin(req, res) {
    try {
        res.send(await listarAtendimentosAdministracao(req.query.status));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function intervirAtendimentoAdmin(req, res) {
    try {
        res.send(await intervirAtendimento(req.params.id, req.body.statusAtendimento, req.body.justificativa, req.usuario.id));
    } catch (erro) {
        const status = erro.message === "Atendimento não encontrado" ? 404 : 400;
        res.status(status).send({ erro: erro.message });
    }
}

// Edição da avaliação e moderação do comentário: 200, 404 ou 400
async function responder(res, operacao) {
    try {
        const resultado = await operacao();

        if (!resultado) {
            return res.status(404).send({ erro: "Serviço não encontrado" });
        }

        res.send(resultado);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function editarFeedback(req, res) {
    await responder(res, () => editarFeedbackServico(req.params.id, req.body));
}

export async function buscarFeedback(req, res) {
    await responder(res, () => buscarFeedbackServico(req.params.id));
}

export async function ocultarComentario(req, res) {
    await responder(res, () => ocultarComentarioServico(req.params.id, req.body?.motivo, req.usuario.id));
}
