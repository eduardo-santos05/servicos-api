import {
    buscarTodas,
    buscarAtivas,
    buscarPorId,
    buscarPorNome,
    salvar,
    atualizarPorId,
    removerPorId,
    existePadrao
} from "../repositories/categoriaRepository.js";
import { CATEGORIAS_PADRAO } from "../config/categoriasPadrao.js";
import { chaveDeTexto, formatarTermo, limparTexto } from "../utils/normalizarTexto.js";

function validarNome(nome) {
    if (typeof nome !== "string" || !limparTexto(nome)) {
        throw new Error("O nome da categoria é obrigatório");
    }

    return formatarTermo(nome);
}

function validarDescricao(descricao) {
    if (typeof descricao !== "string") {
        throw new Error("A descrição da categoria precisa ser um texto");
    }

    return limparTexto(descricao);
}

export async function normalizarCategorias(categorias, jaVinculadas = []) {
    if (!Array.isArray(categorias)) {
        throw new Error("As categorias devem ser uma lista");
    }

    if (!categorias.length) {
        return [];
    }

    const catalogo = await buscarTodas();
    const resultado = new Map();

    for (const item of categorias) {
        const id = item?.id ? String(item.id) : "";
        const chave = chaveDeTexto(typeof item === "string" ? item : item?.nome);

        if (!id && !chave) {
            continue;
        }

        const combina = (idOutro, nomeOutro) => (id && String(idOutro) === id) || (chave && chaveDeTexto(nomeOutro) === chave);
        const oficial = catalogo.find(c => id && String(c._id) === id) ?? catalogo.find(c => combina(c._id, c.nome));
        const anterior = jaVinculadas.find(c => combina(c.id, c.nome) || (oficial && combina(oficial._id, c.nome)));

        if (oficial && (oficial.ativo || anterior)) {
            resultado.set(String(oficial._id), { id: oficial._id, nome: oficial.nome });
        } else if (anterior) {
            resultado.set(chaveDeTexto(anterior.nome), { id: anterior.id, nome: anterior.nome });
        } else {
            throw new Error(`Categoria não disponível: "${limparTexto(typeof item === "string" ? item : item?.nome) || id}". Escolha uma da lista`);
        }
    }

    return [...resultado.values()];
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

// Grava o catálogo inicial uma única vez por banco: depois disso, o que o administrador renomear,
// desativar ou remover não é recriado. Categorias que já existiam com o mesmo nome são aproveitadas.
export async function criarCategoriasPadrao() {
    if (await existePadrao()) {
        return 0;
    }

    let criadas = 0;

    for (const categoria of CATEGORIAS_PADRAO) {
        const existente = await buscarPorNome(categoria.nome);

        if (existente) {
            await atualizarPorId(existente._id, { $set: { padrao: true } });
        } else {
            await salvar({ ...categoria, padrao: true });
            criadas++;
        }
    }

    return criadas;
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

    const atualizada = await atualizarPorId(id, { $set: campos });

    if (atualizada && campos.nome !== undefined) {
        await renomearCategoriaNosPrestadores(id, atualizada.nome);
        await renomearCategoriaNosServicos(id, atualizada.nome);
    }

    return atualizada;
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
