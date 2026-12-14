import Denuncia from "../models/Denuncia.js";

// Repository: a ÚNICA camada que usa o Model (fala com o banco)

export async function buscarTodas() {
    return await Denuncia.find().sort({ criadoEm: -1 });
}

export async function buscarPorId(id) {
    return await Denuncia.findById(id);
}

export async function buscarPorStatus(status) {
    return await Denuncia.find({ status }).sort({ criadoEm: -1 });
}

export async function buscarPorDenuncianteId(denuncianteId) {
    return await Denuncia.find({ denuncianteId }).sort({ criadoEm: -1 });
}

export async function salvar(dados) {
    return await Denuncia.create(dados);
}

export async function atualizarPorId(id, dados) {
    return await Denuncia.findByIdAndUpdate(id, dados, { new: true, runValidators: true });
}

// Registra a providência só se a denúncia ainda estiver aberta (devolve null se já foi resolvida)
export async function resolverSeAberta(id, dados) {
    return await Denuncia.findOneAndUpdate({ _id: id, status: "Aberta" }, dados, { new: true, runValidators: true });
}
