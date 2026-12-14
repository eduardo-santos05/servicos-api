import mongoose from "mongoose";
import {
    buscarTodas,
    buscarPorId,
    buscarPorStatus,
    buscarPorDenuncianteId,
    salvar,
    atualizarPorId,
    resolverSeAberta
} from "../repositories/denunciaRepository.js";
import { criarNotificacao } from "./notificacaoService.js";
import { buscarPorPerfil as buscarUsuariosPorPerfil } from "../repositories/usuarioRepository.js";

export async function listarDenuncias() {
    return await buscarTodas();
}

export async function buscarDenunciaPorId(id) {
    return await buscarPorId(id);
}

export async function buscarDenunciasPorStatus(status) {
    if (typeof status !== "string" || !["Aberta", "Resolvida"].includes(status)) {
        throw new Error("Status de denúncia inválido");
    }

    return await buscarPorStatus(status);
}

export async function listarDenunciasDoUsuario(usuarioId) {
    return await buscarPorDenuncianteId(usuarioId);
}

export async function criarDenuncia(dados, usuario) {
    if (typeof dados.denunciado !== "string" || !dados.denunciado.trim()) {
        throw new Error("Informe quem está sendo denunciado");
    }

    if (typeof dados.descricao !== "string" || !dados.descricao.trim()) {
        throw new Error("A descrição da denúncia é obrigatória");
    }

    const novaDenuncia = {
        denuncianteId: usuario.id,
        denunciante: usuario.nome,
        denunciado: dados.denunciado.trim(),
        descricao: dados.descricao.trim()
    };

    if (dados.servicoId != null) {
        if (typeof dados.servicoId !== "string" || !mongoose.isObjectIdOrHexString(dados.servicoId)) {
            throw new Error("Informe um id de serviço válido");
        }

        novaDenuncia.servicoId = dados.servicoId;
    }

    const denuncia = await salvar(novaDenuncia);

    // Avisa os administradores ativos. Uma falha aqui não desfaz o registro da denúncia.
    try {
        const administradores = (await buscarUsuariosPorPerfil("admin")).filter(admin => admin.ativo);

        await Promise.all(administradores.map(admin => criarNotificacao(admin._id, {
            titulo: "Nova denúncia registrada",
            texto: `${denuncia.denunciante} registrou uma denúncia contra ${denuncia.denunciado}.`,
            evento: "Denúncia",
            link: "pages/admin/denuncias.html"
        })));
    } catch (erro) {
        console.error("Não foi possível notificar os administradores:", erro.message);
    }

    return denuncia;
}

export async function registrarProvidenciaDenuncia(id, providencia) {
    if (typeof providencia !== "string" || !providencia.trim()) {
        throw new Error("Descreva a providência tomada");
    }

    const denuncia = await resolverSeAberta(id, {
        $set: { providencia: providencia.trim(), status: "Resolvida", resolvidoEm: new Date() }
    });

    if (!denuncia) {
        // Não existe ou já foi resolvida: quem chama recebe 404 só se o id for desconhecido
        if (await buscarPorId(id)) {
            throw new Error("Esta denúncia já foi resolvida");
        }

        return null;
    }

    if (denuncia) {
        await criarNotificacao(denuncia.denuncianteId, {
            titulo: "Denúncia resolvida",
            texto: `A sua denúncia contra ${denuncia.denunciado} foi analisada. Providência: ${denuncia.providencia}`,
            evento: "Conta",
            link: "pages/conta/notificacoes.html"
        });
    }

    return denuncia;
}
