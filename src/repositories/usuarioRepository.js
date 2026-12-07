import Usuario from "../models/Usuario.js";

export async function buscarTodos() { 
    return await Usuario.find().select("-senhaHash"); 
}

export async function buscarPorId(id) { 
    return await Usuario.findById(id).select("-senhaHash"); 
}

export async function buscarAtivos() { 
    return await Usuario.find({ ativo: true }).select("-senhaHash"); 
}

export async function buscarInativos() { 
    return await Usuario.find({ ativo: false }).select("-senhaHash"); 
}

export async function buscarPorPerfil(perfil) { 
    return await Usuario.find({ perfis: perfil }).select("-senhaHash"); 
}

export async function buscarPorEmail(email) { 
    return await Usuario.findOne({ email: email.toLowerCase().trim() }); 
}

export async function buscarPorEmailComSenha(email) { 
    return await Usuario.findOne({ email: email.toLowerCase().trim() }).select("+senhaHash"); 
}

export async function salvar(dados) { 
    return await Usuario.create(dados); 
}

export async function atualizarPorId(id, dados) { 
    return await Usuario.findByIdAndUpdate(id, dados, { new: true, runValidators: true }).select("-senhaHash"); 
}

export async function removerPorId(id) { 
    return await Usuario.findByIdAndDelete(id).select("-senhaHash"); 
}
