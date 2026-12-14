import {
    listarUsuarios,
    buscarUsuarioPorId,
    buscarFotoDaConta,
    buscarUsuariosAtivos,
    buscarUsuariosPorPerfil,
    criarUsuario,
    atualizarUsuario,
    removerUsuario,
} from "../services/usuarioService.js";
import { formatarUsuarioDetalhado } from "../utils/formatarRespostas.js";

// Controller: recebe req e res, chama o service e responde

// GET: lista todos (200)
// async: necessário para usar o await dentro da função
export async function listar(req, res) {
    try {
        let usuarios = await listarUsuarios();
        res.send(usuarios.map(formatarUsuarioDetalhado));
    } catch (erro) {
        res.status(500).send({ erro: erro.message });
    }
}

// GET por id: 200, 404 ou 400
export async function buscarMeuPerfil(req, res) {
    try {
        let usuario = await buscarUsuarioPorId(req.usuario.id);

        if (!usuario) {
            return res.status(404).send({ erro: "Usuário não encontrado" });
        }

        res.send({ ...usuario.toJSON(), fotoPerfilUrl: await buscarFotoDaConta(req.usuario.id) });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorId(req, res) {
    try {
        if (req.params.id !== req.usuario.id && !req.usuario.perfis?.includes("admin")) {
            return res.status(403).send({ erro: "Você não pode acessar outra conta" });
        }

        let usuario = await buscarUsuarioPorId(req.params.id);

        if (!usuario) {
            return res.status(404).send({ erro: "Usuário não encontrado" });
        }

        res.send(formatarUsuarioDetalhado(usuario));
    } catch (erro) {
        // _id com formato errado
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarAtivos(req, res) {
    try {
        let usuarios = await buscarUsuariosAtivos();

        if (usuarios.length === 0) {
            return res.status(404).send({ erro: "Não há usuários cadastrados para o filtro informado" });
        }

        res.send(usuarios.map(formatarUsuarioDetalhado));
    } catch (erro) {
        // _id com formato errado
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPorPerfil(req, res) {
    try {
        let usuarios = await buscarUsuariosPorPerfil(req.body.perfis);

        if (usuarios.length === 0) {
            return res.status(404).send({ erro: "Não há usuários cadastrados para o filtro informado" });
        }

        res.send(usuarios.map(formatarUsuarioDetalhado));
    } catch (erro) {
        // _id com formato errado
        res.status(400).send({ erro: erro.message });
    }
}

// POST: 201 ou 400
export async function criar(req, res) {
    try {
        let usuario = await criarUsuario(req.body);
        res.status(201).send(usuario);
    } catch (erro) {
        // Erro de validação do Schema (ou de uma regra do service)
        res.status(400).send({ erro: erro.message });
    }
}

// PUT: 200, 404 ou 400
export async function atualizar(req, res) {
    try {
        if (req.params.id !== req.usuario.id && !req.usuario.perfis?.includes("admin")) {
            return res.status(403).send({ erro: "Você não pode alterar outra conta" });
        }

        let resultado = await atualizarUsuario(req.params.id, req.body, req.usuario);

        if (!resultado) {
            return res.status(404).send({ erro: "Usuário não encontrado" });
        }

        const { trocaDeEmail } = resultado;

        if (trocaDeEmail) {
            return res.send({
                mensagem: trocaDeEmail.enviado
                    ? `Dados atualizados. Enviamos um link para ${trocaDeEmail.novoEmail}: o e-mail da conta só muda depois que você confirmar.`
                    : "Dados atualizados, mas não conseguimos enviar o link de confirmação do novo e-mail agora. Tente novamente em instantes.",
                emailPendente: trocaDeEmail.novoEmail,
                emailEnviado: trocaDeEmail.enviado
            });
        }

        res.send({ mensagem: "Usuário atualizado" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// DELETE: 200, 404 ou 400
export async function remover(req, res) {
    try {

        let usuario = await removerUsuario(req.params.id, req.usuario);

        if (!usuario) {
            return res.status(404).send({ erro: "Usuário não encontrado" });
        }

        res.send({ mensagem: "Usuário removido" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
