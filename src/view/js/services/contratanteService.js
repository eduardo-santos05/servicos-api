import * as contratanteRepository from "../repositories/contratanteRepository.js";
import { somenteDigitos } from "../utils/formatar.js";

// Devolve null quando o usuário ainda não criou o perfil de contratante
export async function buscarMeuPerfil() {
    try {
        return await contratanteRepository.buscarMeuPerfil();
    } catch (erro) {
        if (erro.status === 404) {
            return null;
        }
        throw erro;
    }
}

// Cria (POST /contratantes) ou atualiza (PUT /contratantes/:id) o perfil
export async function salvarMeuPerfil(perfilAtual, dados) {
    const corpo = { ...dados };

    if (corpo.documento !== undefined) {
        corpo.documento = somenteDigitos(corpo.documento);
    }

    if (perfilAtual?._id) {
        return await contratanteRepository.atualizar(perfilAtual._id, corpo);
    }

    return await contratanteRepository.criar(corpo);
}

export async function listarContratantes(tipoPessoa = "") {
    try {
        return tipoPessoa
            ? await contratanteRepository.buscarPorTipoPessoa(tipoPessoa)
            : await contratanteRepository.listar();
    } catch (erro) {
        if (erro.status === 404) {
            return [];
        }
        throw erro;
    }
}

export async function removerContratante(id) {
    return await contratanteRepository.remover(id);
}

const cacheContratantes = new Map();

// GET /contratantes/:id: devolve somente os dados públicos (nome de exibição, tipo de pessoa, foto e métricas)
export async function buscarContratante(id) {
    const chave = String(id);

    if (!cacheContratantes.has(chave)) {
        cacheContratantes.set(chave, contratanteRepository.buscarPorId(chave).catch(() => null));
    }

    return await cacheContratantes.get(chave);
}

// Mapa { _id: nomeExibicao } dos contratantes dos serviços informados
export async function mapaDeNomes(servicos) {
    const ids = [...new Set(servicos.map(s => s.contratanteId).filter(Boolean).map(String))];
    const contratantes = await Promise.all(ids.map(buscarContratante));

    return Object.fromEntries(contratantes.filter(Boolean).map(c => [c._id, c.nomeExibicao]));
}
