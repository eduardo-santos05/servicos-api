import {
    listar,
    buscarPorId,
    buscarMeuPerfil,
    buscarAtivos,
    buscarPorTipoPessoa,
    buscarPorCategoriaId,
    buscarPorCategoriaNome,
    criar,
    atualizar,
    atualizarVerificacao,
    remover,
    listarAvaliacoes
} from "../controllers/prestadorController.js";

import * as certificacao from "../controllers/certificacaoController.js";
import validarDocumento from "../middlewares/validarDocumento.js";
import { autenticar } from "../middlewares/autenticar.js";
import { somenteAdmin } from "../middlewares/somenteAdmin.js";

export function prestadorRoutes(router) {
    router.get("/prestadores/meu-perfil", autenticar, buscarMeuPerfil);
    router.get("/prestadores", listar);
    // Precisa vir antes de "/prestadores/:id"
    router.get("/prestadores/certificacoes", autenticar, somenteAdmin, certificacao.listar);
    router.get("/prestadores/:id/certificacoes/:certificacaoId/documento", autenticar, certificacao.baixarDocumento);
    router.put("/prestadores/:id/certificacoes/:certificacaoId/documento", autenticar, certificacao.enviarDocumento);
    router.put("/prestadores/:id/certificacoes/:certificacaoId", autenticar, somenteAdmin, certificacao.avaliar);
    router.get("/prestadores/:id/avaliacoes", listarAvaliacoes);
    router.get("/prestadores/:id", buscarPorId);
    router.post("/prestadores/ativos", buscarAtivos);
    router.post("/prestadores/filtrar-por-tipo-pessoa", buscarPorTipoPessoa);
    router.post("/prestadores/filtrar-por-id-da-categoria", buscarPorCategoriaId);
    router.post("/prestadores/filtrar-por-nome-da-categoria", buscarPorCategoriaNome);
    router.post("/prestadores", autenticar, validarDocumento, criar);
    router.put("/prestadores/:id", autenticar, validarDocumento, atualizar);
    router.put("/prestadores/:id/verificacao", autenticar, somenteAdmin, atualizarVerificacao);
    router.delete("/prestadores/:id", autenticar, somenteAdmin, remover);
}
