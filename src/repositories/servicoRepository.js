import Servico from "../models/Servico.js";

// Repository: a ÚNICA camada que usa o Model (fala com o banco)

export async function buscarTodos() {
    return await Servico.find({ ativo: true, statusPublicacao: "ativo" });
}

export async function buscarPorId(id, session = null) {
    const consulta = Servico.findOne({ _id: id });

    if (session) {
        consulta.session(session);
    }

    return await consulta;
}

export async function buscarAtivos() {
    return await Servico.find({ ativo: true });
}

export async function buscarInativos() {
    return await Servico.find({ ativo: false });
}

export async function buscarPorCategoriaId(id) {
    return await Servico.find({ 'categoria.id': id, ativo: true, statusPublicacao: "ativo" });
}

export async function buscarPorCategoriaNome(nome) {
    return await Servico.find({ 'categoria.nome': nome, ativo: true, statusPublicacao: "ativo" });
}

export async function buscarPorTags(tags) {
    return await Servico.find({ tags: { $in: tags }, ativo: true, statusPublicacao: "ativo" }).collation({ locale: "pt", strength: 1 });
}

export async function buscarPorTipo(tipo) {
    return await Servico.find({ tipoServico: tipo, ativo: true, statusPublicacao: "ativo" });
}

export async function buscarPorModalidadeAtendimento(modalidade) {
    return await Servico.find({ modalidadeAtendimento: modalidade, ativo: true, statusPublicacao: "ativo" });
}

export async function buscarPorPrestadorId(prestadorId, session = null) {
    const consulta = Servico.find({ prestadorId });

    if (session) {
        consulta.session(session);
    }

    return await consulta;
}

export async function existePorPrestadorId(prestadorId) {
    return await Servico.exists({ prestadorId });
}

export async function existePorContratanteId(contratanteId) {
    return await Servico.exists({ contratanteId });
}

export async function buscarPorContratanteId(contratanteId) {
    return await Servico.find({ contratanteId: contratanteId, ativo: true });
}

export async function buscarPorStatusPublicacao(status) {
    return await Servico.find({ statusPublicacao: status, ativo: true });
}

export async function salvar(dados) {
    return await Servico.create(dados);
}

export async function adicionarFeedbackPorId(id, feedback, session = null) {
    return await Servico.findOneAndUpdate(
        {
            _id: id,
            ativo: true,
            statusAtendimento: "Concluído",
            $or: [
                { feedback: { $exists: false } },
                { feedback: null }
            ]
        },
        {
            $set: { feedback }
        },
        {
            new: true,
            runValidators: true,
            session
        }
    );
}

export async function atualizarPorId(id, dados) {
    return await Servico.findByIdAndUpdate(id, dados, { new: true, runValidators: true });
}

// Troca o status só se o serviço ainda estiver no status que foi lido: dois cliques (ou duas pessoas) ao
// mesmo tempo não aplicam a mesma transição duas vezes. Devolve null quando o status já mudou.
export async function atualizarStatusSe(id, statusAtual, statusNovo, registro) {
    return await Servico.findOneAndUpdate(
        { _id: id, ativo: true, contratanteId: { $ne: null }, statusAtendimento: statusAtual },
        { $set: { statusAtendimento: statusNovo }, $push: { historicoAtendimento: registro } },
        { new: true, runValidators: true }
    );
}

export async function inativarPorId(id) {
    return await Servico.findOneAndUpdate(
        { _id: id, ativo: true },
        {
            $set: {
                ativo: false,
                inativadoEm: new Date()
            }
        },
        {
            new: true,
            runValidators: true
        }
    );
}

export async function removerPorId(id) {
    return await Servico.findOneAndDelete({ _id: id, ativo: true });
}
// Mesmo caso dos prestadores: o serviço guarda uma cópia do nome da categoria
export async function renomearCategoriaNosServicos(id, nome) {
    return await Servico.updateMany({ "categoria.id": id }, { $set: { "categoria.nome": nome } });
}

export async function listarAtendimentosAdmin(filtros = {}) {
    return await Servico.find({ ativo: true, contratanteId: { $ne: null }, ...(filtros.statusAtendimento ? { statusAtendimento: filtros.statusAtendimento } : {}) }).populate("prestadorId", "nomeExibicao").populate("contratanteId", "nomeExibicao").populate("historicoAtendimento.alteradoPor", "nome").sort({ atualizadoEm: -1 });
}

export async function atualizarStatusAdminSe(id, statusAtual, statusNovo, registro) {
    return await Servico.findOneAndUpdate({ _id: id, ativo: true, contratanteId: { $ne: null }, statusAtendimento: statusAtual }, { $set: { statusAtendimento: statusNovo }, $push: { historicoAtendimento: registro } }, { new: true, runValidators: true });
}

// Altera a avaliação somente se o serviço ainda atender ao filtro informado
export async function atualizarFeedbackSe(id, filtro, dados, session = null) {
    return await Servico.findOneAndUpdate(
        { _id: id, ...filtro },
        { $set: dados },
        { new: true, runValidators: true, session }
    );
}
