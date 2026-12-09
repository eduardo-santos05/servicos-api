import {
    buscarTodas,
    buscarAtivas,
    buscarPorId,
    buscarPorNome,
    salvar,
    atualizarPorId,
    removerPorId
} from "../repositories/categoriaRepository.js";

function validarNome(nome) {
    if (typeof nome !== "string" || !nome.trim()) {
        throw new Error("O nome da categoria é obrigatório");
    }

    return nome.trim();
}

function validarDescricao(descricao) {
    if (typeof descricao !== "string") {
        throw new Error("A descrição da categoria precisa ser um texto");
    }

    return descricao.trim();
}

export async function listarCategorias() {
    return await buscarAtivas();
}

export async function listarTodasCategorias() {
    return await buscarTodas();
}

export async function buscarCategoriaPorId(id) {
    return await buscarPorId(id);
}

export async function criarCategoria(dados) {
    const nome = validarNome(dados.nome);

    if (await buscarPorNome(nome)) {
        throw new Error("Já existe uma categoria com este nome");
    }

    const novaCategoria = { nome };

    if (dados.descricao !== undefined) {
        novaCategoria.descricao = validarDescricao(dados.descricao);
    }

    return await salvar(novaCategoria);
}

export async function atualizarCategoria(id, dados) {
    const campos = {};

    if (dados.nome !== undefined) {
        campos.nome = validarNome(dados.nome);

        const existente = await buscarPorNome(campos.nome);

        if (existente && String(existente._id) !== String(id)) {
            throw new Error("Já existe uma categoria com este nome");
        }
    }

    if (dados.descricao !== undefined) {
        campos.descricao = validarDescricao(dados.descricao);
    }

    if (Object.keys(campos).length === 0) {
        throw new Error("Informe ao menos um campo para atualizar");
    }

    return await atualizarPorId(id, { $set: campos });
}

export async function atualizarSituacaoCategoria(id, ativo) {
    if (typeof ativo !== "boolean") {
        throw new Error("Informe a situação da categoria em \"ativo\" (true ou false)");
    }

    return await atualizarPorId(id, { $set: { ativo } });
}

export async function removerCategoria(id) {
    return await removerPorId(id);
}
