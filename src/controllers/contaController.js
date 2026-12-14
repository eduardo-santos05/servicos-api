import {
    solicitarRecuperacaoSenha,
    redefinirSenha,
    alterarSenha,
    buscarUsuariosInativos,
    alterarSituacaoUsuario,
    confirmarEmail,
    reenviarConfirmacaoEmail,
    inativarPropriaConta,
    solicitarExclusaoDaConta,
    obterPreferenciasDaConta,
    salvarPreferenciasDaConta,
    DIAS_PARA_EXCLUSAO
} from "../services/contaService.js";
import { gerarToken } from "../services/authService.js";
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

        // As sessões antigas deixam de valer; devolve um token novo para a sessão atual continuar
        res.send({ mensagem: "Senha alterada", token: gerarToken(usuario) });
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

// POST /confirmar-email: 200 ou 400
export async function confirmar(req, res) {
    try {
        await confirmarEmail(req.body.token);
        res.send({ mensagem: "E-mail confirmado. Você já pode entrar." });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// POST /reenviar-confirmacao: 200 ou 400
export async function reenviarConfirmacao(req, res) {
    try {
        const { enviado } = await reenviarConfirmacaoEmail(req.body.email);

        if (!enviado) {
            return res.status(503).send({ erro: "Não foi possível enviar o e-mail agora. Tente novamente em alguns minutos." });
        }

        res.send({ mensagem: "Se houver uma conta aguardando confirmação para este e-mail, um novo link foi enviado" });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// PUT /usuarios/:id/inativar: 200, 403, 404 ou 400
export async function inativarConta(req, res) {
    try {
        if (req.params.id !== req.usuario.id) {
            return res.status(403).send({ erro: "Você não pode inativar outra conta" });
        }

        if (!await inativarPropriaConta(req.params.id, req.body.senha)) {
            return res.status(404).send({ erro: "Usuário não encontrado" });
        }

        res.send({ mensagem: "Conta inativada. Para reativá-la, basta fazer login novamente." });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

// POST /usuarios/:id/exclusao: 200, 403, 404 ou 400
export async function solicitarExclusao(req, res) {
    try {
        if (req.params.id !== req.usuario.id) {
            return res.status(403).send({ erro: "Você não pode excluir outra conta" });
        }

        const usuario = await solicitarExclusaoDaConta(req.params.id, req.body.senha);

        if (!usuario) {
            return res.status(404).send({ erro: "Usuário não encontrado" });
        }

        res.send({
            mensagem: `Exclusão agendada. A conta será apagada definitivamente em ${DIAS_PARA_EXCLUSAO} dias. Faça login antes disso para cancelar.`,
            exclusaoAgendadaPara: usuario.exclusaoAgendadaPara
        });
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function buscarPreferencias(req, res) {
    try {
        const preferencias = await obterPreferenciasDaConta(req.usuario.id);
        res.send(preferencias);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}

export async function atualizarPreferencias(req, res) {
    try {
        const preferencias = await salvarPreferenciasDaConta(req.usuario.id, req.body);

        if (!preferencias) {
            return res.status(404).send({ erro: "Usuário não encontrado" });
        }

        res.send(preferencias);
    } catch (erro) {
        res.status(400).send({ erro: erro.message });
    }
}
