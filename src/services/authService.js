import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { buscarPorEmail, buscarPorEmailComSenha, salvar } from "../repositories/usuarioRepository.js";

export async function cadastrarUsuario(dados) {

    if (typeof dados.nome !== "string" || !dados.nome.trim()) {
        throw new Error("O nome é obrigatório");
    }
        
    if (typeof dados.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) {
        throw new Error("Informe um e-mail válido");
    }
        
    if (typeof dados.senha !== "string" || dados.senha.length < 8) {
        throw new Error("A senha precisa ter pelo menos 8 caracteres");
    }
        
    const email = dados.email.trim().toLowerCase();

    if (await buscarPorEmail(email)) {
        throw new Error("E-mail já cadastrado");
    }
        
    const senhaHash = await bcrypt.hash(dados.senha, 10);

    return await salvar({ nome: dados.nome.trim(), email, senhaHash });
}

export async function fazerLogin(email, senha) {
    if (typeof email !== "string" || typeof senha !== "string") {
        return null;
    }

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET não está configurado");
    }

    const usuario = await buscarPorEmailComSenha(email);

    if (!usuario || !usuario.ativo) {
        return null;
    }

    if (!await bcrypt.compare(senha, usuario.senhaHash)) {
        return null;
    }

    const token = jwt.sign(
        { id: usuario._id.toString(), nome: usuario.nome, email: usuario.email, perfis: usuario.perfis ?? [] },
        process.env.JWT_SECRET,
        { algorithm: "HS256", expiresIn: process.env.JWT_EXPIRES_IN || "8h" }
    );
    
    return { usuario: usuario.toJSON(), token };
}
