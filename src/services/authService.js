import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
    buscarPorEmail,
    buscarPorEmailComSenha,
    salvar,
} from "../repositories/usuarioRepository.js";

export async function cadastrarUsuario(dados) {
    if (!dados.senha || dados.senha.length < 8) {
        throw new Error("A senha precisa ter pelo menos 8 caracteres");
    }
    if (dados.email) {
        let email = dados.email.trim().toLowerCase();
        let existentes = await buscarPorEmail(email);
        if (existentes.length > 0) {
            throw new Error("E-mail já cadastrado");
        }
    }
    let senhaHash = await bcrypt.hash(dados.senha, 10);
    // Só os campos escolhidos: o tipo nunca vem do body
    return await salvar({
        nome: dados.nome,
        email: dados.email,
        senhaHash: senhaHash,
    });
}

export async function fazerLogin(email, senha) {
    if (!email || !senha) {
        return null;
    }
    let encontrados = await buscarPorEmailComSenha(email.trim().toLowerCase());
    if (encontrados.length === 0) {
        return null;
    }
    let usuario = encontrados[0];
    let confere = await bcrypt.compare(senha, usuario.senhaHash);
    if (!confere) {
        return null;
    }
    let token = jwt.sign(
        { id: usuario._id, nome: usuario.nome, email: usuario.email, perfis: usuario.perfis },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
    );
    return { usuario: usuario, token: token };
}