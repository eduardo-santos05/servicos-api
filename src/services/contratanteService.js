import {
    buscarTodos,
    buscarPorId,
    buscarAtivos,
    buscarPorTipoPessoa,
    salvar,
    atualizarPorId,
    removerPorId,
} from "../repositories/contratanteRepository.js"

function validarEnderecos(enderecos) {
    if (!Array.isArray(enderecos)) {
        throw new Error("A lista de endereços deve ser um array")
    }

    if (enderecos.length === 0) {
        return enderecos
    }

    const principais = enderecos.filter(endereco => endereco.principal === true)

    if (principais.length > 1) {
        throw new Error("O contratante pode possuir somente um endereço principal")
    }

    if (principais.length === 0) {
        enderecos[0].principal = true
    }

    return enderecos;
}

function definirPrincipal(enderecos, enderecoId) {

    const enderecoEncontrado = enderecos.find(endereco => endereco._id.toString() === enderecoId.toString())

    if (!enderecoEncontrado) {
        throw new Error("Endereço não encontrado")
    }

    enderecos.forEach(endereco => {
        endereco.principal = endereco._id.toString() === enderecoId.toString()
    })

    return enderecos
}

export async function listarContratantes() {
    return await buscarTodos()
}

export async function buscarContratantePorId(id) {
    return await buscarPorId(id)
}

export async function buscarContratantesAtivos() {
    return await buscarAtivos()
}

export async function buscarContratantesPorTipoPessoa(tipoPessoa) {
    return await buscarPorTipoPessoa(tipoPessoa)
}

export async function criarContratante(dados) {
    const dadosContratante = { ...dados }

    if (dadosContratante.enderecos !== undefined) {
        dadosContratante.enderecos = validarEnderecos(dadosContratante.enderecos)
    } else {
        dadosContratante.enderecos = []
    }

    return await salvar(dadosContratante);
}

export async function atualizarContratante(id, dados) {
    const dadosContratante = { ...dados }

    if (dadosContratante.enderecos !== undefined) {
        dadosContratante.enderecos = validarEnderecos(dadosContratante.enderecos)
    }

    return await atualizarPorId(id, dadosContratante)
}

export async function adicionarEndereco(id, dadosEndereco) {
    const contratante = await buscarPorId(id)

    if (!contratante) {
        throw new Error("Contratante não encontrado")
    }

    const enderecos = contratante.enderecos
    const novoEndereco = { ...dadosEndereco }

    if (enderecos.length === 0) {
        novoEndereco.principal = true
    } else if (novoEndereco.principal === true) {
        enderecos.forEach(endereco => { endereco.principal = false })

    } else {
        const possuiPrincipal = enderecos.some(endereco => endereco.principal === true)

        if (!possuiPrincipal) {
            novoEndereco.principal = true
        } else {
            novoEndereco.principal = false
        }
    }

    enderecos.push(novoEndereco)

    await contratante.save()

    return contratante
}

export async function atualizarEndereco(id, enderecoId, dadosEndereco) {
    const contratante = await buscarPorId(id)

    if (!contratante) {
        throw new Error("Contratante não encontrado")
    }

    const endereco = contratante.enderecos.id(enderecoId)

    if (!endereco) {
        throw new Error("Endereço não encontrado")
    }

    const camposPermitidos = [
        "apelido",
        "cep",
        "logradouro",
        "numero",
        "complemento",
        "bairro",
        "cidade",
        "estado",
        "pontoReferencia"
    ]

    camposPermitidos.forEach(campo => {
        if (dadosEndereco[campo] !== undefined) {
            endereco[campo] = dadosEndereco[campo]
        }
    })

    if (dadosEndereco.principal === true) {
        definirPrincipal(contratante.enderecos, enderecoId)
    } else if (dadosEndereco.principal === false) {
        const outroPrincipal = contratante.enderecos.some(outro => outro._id.toString() !== enderecoId.toString() && outro.principal === true)

        if (!outroPrincipal) {
            throw new Error("Defina outro endereço como principal antes de retirar esta condição")
        }

        endereco.principal = false
    }

    await contratante.save()

    return contratante
}

export async function removerEndereco(id, enderecoId) {
    const contratante = await buscarPorId(id)

    if (!contratante) {
        throw new Error("Contratante não encontrado")
    }

    const endereco = contratante.enderecos.id(enderecoId)

    if (!endereco) {
        throw new Error("Endereço não encontrado")
    }

    const eraPrincipal = endereco.principal

    endereco.deleteOne()

    if (eraPrincipal && contratante.enderecos.length > 0) {
        contratante.enderecos[0].principal = true
    }

    await contratante.save()

    return contratante
}

export async function definirEnderecoPrincipal(id,enderecoId) {
    const contratante = await buscarPorId(id)

    if (!contratante) {
        throw new Error("Contratante não encontrado")
    }

    definirPrincipal(contratante.enderecos, enderecoId)

    await contratante.save()

    return contratante
}


export async function removerContratante(id) {
    return await removerPorId(id)
}