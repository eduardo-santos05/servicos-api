import {
    buscarTodos,
    buscarPorId,
    buscarPorUsuarioId,
    buscarAtivos,
    buscarPorTipoPessoa,
    salvar,
    atualizarPorId,
    removerPorId
} from "../repositories/contratanteRepository.js";
import { existePorContratanteId } from "../repositories/servicoRepository.js";
import { atualizarPorId as atualizarUsuarioPorId } from "../repositories/usuarioRepository.js";
import { normalizarContato, validarFotoPerfil } from "../utils/validarCampos.js";

function validarTipoEDocumento(dados) {
    if (dados.tipoPessoa === "PF" && dados.documento !== undefined && dados.documento.length !== 11) {
        throw new Error("Pessoa física (PF) deve informar um CPF");
    }

    if (dados.tipoPessoa === "PJ" && dados.documento !== undefined && dados.documento.length !== 14) {
        throw new Error("Pessoa jurídica (PJ) deve informar um CNPJ");
    }
}

const CAMPOS_PERMITIDOS = [
    "tipoPessoa",
    "nomeExibicao",
    "razaoSocialOuNomeCompleto",
    "documento",
    "inscricaoEstadualOuMunicipal",
    "fotoPerfilUrl",
    "contato",
    "enderecos"
];

function filtrarCampos(dados) {
    validarTipoEDocumento(dados);

    const filtrado = {};

    CAMPOS_PERMITIDOS.forEach(campo => {
        if (dados[campo] !== undefined) {
            filtrado[campo] = dados[campo];
        }
    });

    if (filtrado.contato !== undefined) {
        filtrado.contato = normalizarContato(filtrado.contato, true);
    }

    if (filtrado.fotoPerfilUrl !== undefined) {
        filtrado.fotoPerfilUrl = validarFotoPerfil(filtrado.fotoPerfilUrl);
    }

    return filtrado;
}

function validarEnderecos(enderecos) {
    if (!Array.isArray(enderecos)) {
        throw new Error("A lista de endereços deve ser um array");
    }

    if (!enderecos.length) {
        return enderecos;
    }

    const principais = enderecos.filter(e => e.principal === true);

    if (principais.length > 1) {
        throw new Error("O contratante pode possuir somente um endereço principal");
    }

    if (!principais.length) {
        enderecos[0].principal = true;
    }

    return enderecos;
}

function definirPrincipal(enderecos, enderecoId) {
    const encontrado = enderecos.find(e => e._id.toString() === enderecoId.toString());

    if (!encontrado) {
        throw new Error("Endereço não encontrado");
    }

    enderecos.forEach(e => {
        e.principal = e._id.toString() === enderecoId.toString();
    });
}

export async function listarContratantes() {
    return await buscarTodos();
}

export async function buscarContratantePorId(id) {
    return await buscarPorId(id);
}

export async function buscarContratanteDoUsuario(usuarioId) {
    return await buscarPorUsuarioId(usuarioId);
}

export async function buscarContratantesAtivos() {
    return await buscarAtivos();
}

export async function buscarContratantesPorTipoPessoa(tipoPessoa) {
    if (typeof tipoPessoa !== "string" || !["PF", "PJ"].includes(tipoPessoa)) {
        throw new Error("Tipo de pessoa inválido");
    }

    return await buscarPorTipoPessoa(tipoPessoa);
}

export async function criarContratante(dados, usuarioId) {
    if (await buscarPorUsuarioId(usuarioId)) {
        throw new Error("Este usuário já possui um perfil de contratante");
    }

    const novo = { ...filtrarCampos(dados), usuarioId };

    novo.enderecos = validarEnderecos(novo.enderecos ?? []);

    const contratante = await salvar(novo);

    await atualizarUsuarioPorId(usuarioId, { $addToSet: { perfis: "contratante" }, $set: { contratanteId: contratante._id } });

    return contratante;
}

export async function atualizarContratante(id, usuarioId, dados) {
    const atualizacao = filtrarCampos(dados);

    if (atualizacao.enderecos !== undefined) {
        atualizacao.enderecos = validarEnderecos(atualizacao.enderecos);
    }

    return await atualizarPorId(id, usuarioId, atualizacao);
}

export async function removerContratante(id) {
    const contratante = await buscarPorId(id);

    if (!contratante) {
        return null;
    }

    if (await existePorContratanteId(id)) {
        throw new Error("Este contratante possui serviços vinculados e não pode ser removido");
    }

    await removerPorId(id);

    await atualizarUsuarioPorId(contratante.usuarioId, {
        $pull: { perfis: "contratante" },
        $set: { contratanteId: null }
    });

    return contratante;
}

export async function adicionarEndereco(id, dadosEndereco) {
    const c = await buscarPorId(id);

    if (!c) {
        throw new Error("Contratante não encontrado");
    }

    const novo = { ...dadosEndereco };

    if (!c.enderecos.length || novo.principal === true) {
        c.enderecos.forEach(e => {
            e.principal = false;
        });

        novo.principal = true;
    } else {
        novo.principal = false;
    }

    c.enderecos.push(novo);

    await c.save();

    return c;
}

export async function atualizarEndereco(id, enderecoId, dadosEndereco) {
    const c = await buscarPorId(id);

    if (!c) {
        throw new Error("Contratante não encontrado");
    }

    const e = c.enderecos.id(enderecoId);

    if (!e) {
        throw new Error("Endereço não encontrado");
    }

    [
        "apelido",
        "cep",
        "logradouro",
        "numero",
        "complemento",
        "bairro",
        "cidade",
        "estado",
        "pontoReferencia"
    ].forEach(k => {
        if (dadosEndereco[k] !== undefined) {
            e[k] = dadosEndereco[k];
        }
    });

    if (dadosEndereco.principal === true) {
        definirPrincipal(c.enderecos, enderecoId);
    }

    if (dadosEndereco.principal === false && e.principal) {
        const outro = c.enderecos.find(x => x._id.toString() !== enderecoId.toString());

        if (!outro) {
            throw new Error("O único endereço deve permanecer como principal");
        }

        definirPrincipal(c.enderecos, outro._id);
    }

    await c.save();

    return c;
}

export async function removerEndereco(id, enderecoId) {
    const c = await buscarPorId(id);

    if (!c) {
        throw new Error("Contratante não encontrado");
    }

    const e = c.enderecos.id(enderecoId);

    if (!e) {
        throw new Error("Endereço não encontrado");
    }

    const principal = e.principal;

    e.deleteOne();

    if (principal && c.enderecos.length) {
        c.enderecos[0].principal = true;
    }

    await c.save();

    return c;
}

export async function definirEnderecoPrincipal(id, enderecoId) {
    const c = await buscarPorId(id);

    if (!c) {
        throw new Error("Contratante não encontrado");
    }

    definirPrincipal(c.enderecos, enderecoId);

    await c.save();

    return c;
}