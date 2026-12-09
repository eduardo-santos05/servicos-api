import {
    solicitarRecuperacaoSenha,
    redefinirSenha,
    alterarSenha,
    buscarUsuariosInativos,
    alterarSituacaoUsuario
} from "../services/contaService.js";
import { formatarUsuarioDetalhado } from "../utils/formatarRespostas.js";

// Controller: recebe req e res, chama o service e responde

// POST /recuperar-senha: 200 ou 400
export async function recuperarSenha(req, res) {
    try {
        await solicitarRecuperacaoSenha(req.body.email);
        res.send({ mensagem: "Se existir uma conta para este e-mail, as instruções de redefinição foram enviadas" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// POST /redefinir-senha: 200 ou 400
export async function redefinir(req, res) {
    try {
        await redefinirSenha(req.body.token, req.body.senha);
        res.send({ mensagem: "Senha redefinida" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// PUT /usuarios/:id/senha: 200, 403, 404 ou 400
export async function atualizarSenha(req, res) {
    try {
        if (req.params.id !== req.usuario.id) {
            return res.status(403).send({ erro: "Você não pode alterar a senha de outra conta" });
        }

        let usuario = await alterarSenha(req.params.id, req.body.senhaAtual, req.body.novaSenha);

        if (!usuario) {
            return res.status(404).send({ erro: "Usuário não encontrado" });
        }

        res.send({ mensagem: "Senha alterada" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// POST /usuarios/inativos: 200, 404 ou 400
export async function buscarInativos(req, res) {
    try {
        let usuarios = await buscarUsuariosInativos();

        if (usuarios.length === 0) {
            return res.status(404).send({ erro: "Não há usuários cadastrados para o filtro informado" });
        }

        res.send(usuarios.map(formatarUsuarioDetalhado));
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// PUT /usuarios/:id/situacao: 200, 404 ou 400
export async function atualizarSituacao(req, res) {
    try {
        let usuario = await alterarSituacaoUsuario(req.params.id, req.body.ativo, req.usuario);

        if (!usuario) {
            return res.status(404).send({ erro: "Usuário não encontrado" });
        }

        res.send({ mensagem: usuario.ativo ? "Usuário ativado" : "Usuário desativado", ativo: usuario.ativo });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
