import Categoria from "../models/Categoria.js";

// Repository: a ÚNICA camada que usa o Model (fala com o banco)

export async function buscarTodas() {
    return await Categoria.find().sort({ nome: 1 });
}

export async function buscarAtivas() {
    return await Categoria.find({ ativo: true }).sort({ nome: 1 });
}

export async function buscarPorId(id) {
    return await Categoria.findById(id);
}

export async function buscarPorNome(nome) {
    return await Categoria.findOne({ nome }).collation({ locale: "pt", strength: 1 });
}

export async function existePadrao() {
    return await Categoria.exists({ padrao: true });
}

export async function salvar(dados) {
    return await Categoria.create(dados);
}

export async function atualizarPorId(id, dados) {
    return await Categoria.findByIdAndUpdate(id, dados, { new: true, runValidators: true });
}

export async function removerPorId(id) {
    return await Categoria.findByIdAndDelete(id);
}
