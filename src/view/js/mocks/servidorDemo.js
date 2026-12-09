// Servidor de demonstração: responde às MESMAS rotas da API usando dados no navegador.
// Só é carregado quando CONFIG.MODO_DEMO é true. Não substitui o back end real.
import { semente } from "./dados.js";

const CHAVE = "demo_db_v2";

function carregar() {
    const salvo = localStorage.getItem(CHAVE);

    if (salvo) {
        return JSON.parse(salvo);
    }

    const inicial = semente();
    localStorage.setItem(CHAVE, JSON.stringify(inicial));
    return inicial;
}

function salvar(d) {
    localStorage.setItem(CHAVE, JSON.stringify(d));
}

export function lerDemo() {
    return carregar();
}

export function gravarDemo(funcao) {
    const d = carregar();
    const resultado = funcao(d);
    salvar(d);
    return resultado;
}

const ok = (corpo, status = 200) => ({ status, corpo });
const erro = (mensagem, status = 400) => ({ status, corpo: { erro: mensagem } });
const lista = (itens, nome) => itens.length ? ok(itens) : erro(`Não há ${nome} cadastrados para o filtro informado`, 404);
const agora = () => new Date().toISOString();
const novoId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join("");

// Mesmos formatos de src/utils/formatarRespostas.js
const prestadorPublico = (p) => ({
    _id: p._id, tipoPessoa: p.tipoPessoa, nomeExibicao: p.nomeExibicao, fotoPerfilUrl: p.fotoPerfilUrl, biografia: p.biografia,
    categorias: p.categorias, especialidades: p.especialidades,
    certificacoes: p.certificacoes?.map(c => ({ nome: c.nome, verificado: c.verificado })),
    portfolio: p.portfolio, disponibilidade: p.disponibilidade,
    statusVerificacao: p.statusVerificacao, verificado: p.statusVerificacao === "verificado",
    metricas: { mediaAvaliacoes: p.metricas?.mediaAvaliacoes, totalAvaliacoes: p.metricas?.totalAvaliacoes, servicosConcluidos: p.metricas?.servicosConcluidos },
    endereco: p.endereco ? { cidade: p.endereco.cidade, estado: p.endereco.estado } : undefined
});
const contratantePublico = (c) => ({
    _id: c._id, tipoPessoa: c.tipoPessoa, nomeExibicao: c.nomeExibicao, fotoPerfilUrl: c.fotoPerfilUrl,
    metricas: { avaliacaoMediaRecebida: c.metricas?.avaliacaoMediaRecebida, totalAvaliacoes: c.metricas?.totalAvaliacoes, contratacoesConcluidas: c.metricas?.contratacoesConcluidas }
});
const usuarioPublico = (u) => ({ _id: u._id, nome: u.nome, email: u.email, fotoPerfilUrl: u.fotoPerfilUrl, perfis: u.perfis ?? [], ativo: u.ativo, criadoEm: u.criadoEm });

// Todos os prestadores ativos são listados; a resposta indica quem está verificado
const visiveis = (d) => d.prestadores.filter(p => p.ativo);
const publicados = (d) => d.servicos.filter(s => s.ativo && s.statusPublicacao === "ativo");

const TRANSICOES = {
    prestador: { "Solicitado": ["Aceito", "Cancelado"], "Aceito": ["Concluído", "Cancelado"] },
    contratante: { "Solicitado": ["Cancelado"], "Aceito": ["Cancelado"] }
};

const rotas = [];

// nivel: "publico" | "auth" | "admin"
function R(metodo, caminho, nivel, funcao) {
    rotas.push({ metodo, nivel, funcao, re: new RegExp("^" + caminho.replace(/:id/g, "([^/]+)") + "$") });
}

/* ---------- Autenticação ---------- */
R("POST", "/cadastro", "publico", ({ d, corpo }) => {
    if (!corpo.nome) return erro("O nome é obrigatório");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(corpo.email ?? "")) return erro("Informe um e-mail válido");
    if ((corpo.senha ?? "").length < 8) return erro("A senha precisa ter pelo menos 8 caracteres");
    if (d.usuarios.some(u => u.email === corpo.email.toLowerCase())) return erro("E-mail já cadastrado");

    const usuario = { _id: novoId(), nome: corpo.nome, email: corpo.email.toLowerCase(), perfis: [], contratanteId: null, prestadorId: null, ativo: true, criadoEm: agora() };
    d.usuarios.push(usuario);
    return ok(usuario, 201);
});

R("POST", "/login", "publico", ({ d, corpo }) => {
    // Na demonstração qualquer senha é aceita para os e-mails cadastrados
    const usuario = d.usuarios.find(u => u.email === String(corpo.email).toLowerCase().trim() && u.ativo);
    return usuario && corpo.senha ? ok({ usuario, token: "demo." + usuario._id }) : erro("E-mail ou senha inválidos", 401);
});

/* ---------- Usuários ---------- */
R("GET", "/usuarios", "admin", ({ d }) => ok(d.usuarios.map(usuarioPublico)));
R("GET", "/usuarios/meu-perfil", "auth", ({ usuario }) => ok(usuario));
R("GET", "/usuarios/:id", "auth", ({ d, id }) => {
    const u = d.usuarios.find(x => x._id === id);
    return u ? ok(usuarioPublico(u)) : erro("Usuário não encontrado", 404);
});
R("POST", "/usuarios/inativos", "admin", ({ d }) => lista(d.usuarios.filter(u => !u.ativo).map(usuarioPublico), "usuários"));
R("POST", "/usuarios/ativos", "admin", ({ d }) => lista(d.usuarios.filter(u => u.ativo).map(usuarioPublico), "usuários"));
R("POST", "/usuarios/buscar-por-perfil", "admin", ({ d, corpo }) => lista(d.usuarios.filter(u => u.perfis.includes(corpo.perfis)).map(usuarioPublico), "usuários"));
R("PUT", "/usuarios/:id", "auth", ({ d, id, corpo, usuario }) => {
    if (id !== usuario._id && !usuario.perfis.includes("admin")) return erro("Você não pode alterar outra conta", 403);
    const u = d.usuarios.find(x => x._id === id);
    if (!u) return erro("Usuário não encontrado", 404);
    if (corpo.nome) u.nome = corpo.nome;
    if (corpo.email) u.email = corpo.email.toLowerCase();
    return ok({ mensagem: "Usuário atualizado" });
});
R("DELETE", "/usuarios/:id", "admin", ({ d, id, usuario }) => {
    const u = d.usuarios.find(x => x._id === id);
    if (!u) return erro("Usuário não encontrado", 404);
    if (id === usuario._id) return erro("Você não pode remover a sua própria conta");
    if (u.perfis.includes("contratante") || u.perfis.includes("prestador")) return erro("O usuário possui perfil de contratante ou prestador. Remova esses perfis antes");
    d.usuarios = d.usuarios.filter(x => x._id !== id);
    return ok({ mensagem: "Usuário removido" });
});

/* ---------- Prestadores ---------- */
R("GET", "/prestadores/meu-perfil", "auth", ({ d, usuario }) => {
    const p = d.prestadores.find(x => x.usuarioId === usuario._id && x.ativo);
    return p ? ok(p) : erro("Perfil de prestador não encontrado", 404);
});
R("GET", "/prestadores", "publico", ({ d }) => ok(visiveis(d).map(prestadorPublico)));
R("GET", "/prestadores/:id", "publico", ({ d, id }) => {
    const p = visiveis(d).find(x => x._id === id);
    return p ? ok(prestadorPublico(p)) : erro("Prestador não encontrado", 404);
});
R("POST", "/prestadores/ativos", "publico", ({ d }) => lista(visiveis(d).map(prestadorPublico), "prestadores"));
R("POST", "/prestadores/filtrar-por-tipo-pessoa", "publico", ({ d, corpo }) => lista(visiveis(d).filter(p => p.tipoPessoa === corpo.tipoPessoa).map(prestadorPublico), "prestadores"));
R("POST", "/prestadores/filtrar-por-id-da-categoria", "publico", ({ d, corpo }) => lista(visiveis(d).filter(p => p.categorias.some(c => c.id === corpo.id)).map(prestadorPublico), "prestadores"));
R("POST", "/prestadores/filtrar-por-nome-da-categoria", "publico", ({ d, corpo }) => lista(visiveis(d).filter(p => p.categorias.some(c => c.nome === corpo.nome)).map(prestadorPublico), "prestadores"));
R("POST", "/prestadores", "auth", ({ d, corpo, usuario }) => {
    if (d.prestadores.some(p => p.usuarioId === usuario._id)) return erro("Este usuário já possui um perfil de prestador");
    if (!corpo.nomeExibicao) return erro("O nome de exibição é obrigatório");
    const p = { ...corpo, _id: novoId(), usuarioId: usuario._id, statusVerificacao: "pendente", metricas: { mediaAvaliacoes: 0, totalAvaliacoes: 0, servicosConcluidos: 0 }, ativo: true, criadoEm: agora(), atualizadoEm: agora() };
    d.prestadores.push(p);
    const u = d.usuarios.find(x => x._id === usuario._id);
    u.perfis = [...new Set([...u.perfis, "prestador"])];
    u.prestadorId = p._id;
    return ok(p, 201);
});
R("PUT", "/prestadores/:id/verificacao", "admin", ({ d, id, corpo }) => {
    const p = d.prestadores.find(x => x._id === id);
    if (!p) return erro("Prestador não encontrado", 404);
    if (!["pendente", "em_analise", "verificado", "rejeitado"].includes(corpo.statusVerificacao)) return erro("Status de verificação inválido. Use: pendente, em_analise, verificado, rejeitado");
    p.statusVerificacao = corpo.statusVerificacao;
    return ok({ mensagem: "Verificação atualizada", statusVerificacao: p.statusVerificacao });
});
R("PUT", "/prestadores/:id", "auth", ({ d, id, corpo, usuario }) => {
    const p = d.prestadores.find(x => x._id === id && x.usuarioId === usuario._id);
    if (!p) return erro("Prestador não encontrado", 404);
    if (corpo.metricas) return erro("Não é permitido alterar métricas manualmente.");
    Object.assign(p, corpo, { atualizadoEm: agora() });
    return ok({ mensagem: "Prestador atualizado" });
});
R("DELETE", "/prestadores/:id", "admin", ({ d, id }) => {
    if (!d.prestadores.some(x => x._id === id)) return erro("Prestador não encontrado", 404);
    if (d.servicos.some(s => s.prestadorId === id)) return erro("Este prestador possui serviços vinculados e não pode ser removido");
    d.prestadores = d.prestadores.filter(x => x._id !== id);
    return ok({ mensagem: "Prestador removido" });
});

/* ---------- Contratantes ---------- */
R("GET", "/contratantes/meu-perfil", "auth", ({ d, usuario }) => {
    const c = d.contratantes.find(x => x.usuarioId === usuario._id && x.ativo);
    return c ? ok(c) : erro("Perfil de contratante não encontrado", 404);
});
R("GET", "/contratantes", "admin", ({ d }) => ok(d.contratantes.filter(c => c.ativo).map(contratantePublico)));
R("GET", "/contratantes/:id", "auth", ({ d, id }) => {
    const c = d.contratantes.find(x => x._id === id && x.ativo);
    return c ? ok(contratantePublico(c)) : erro("Contratante não encontrado", 404);
});
R("POST", "/contratantes/ativos", "admin", ({ d }) => lista(d.contratantes.filter(c => c.ativo).map(contratantePublico), "contratantes"));
R("POST", "/contratantes/filtrar-por-tipo-pessoa", "admin", ({ d, corpo }) => lista(d.contratantes.filter(c => c.ativo && c.tipoPessoa === corpo.tipoPessoa).map(contratantePublico), "contratantes"));
R("POST", "/contratantes", "auth", ({ d, corpo, usuario }) => {
    if (d.contratantes.some(c => c.usuarioId === usuario._id)) return erro("Este usuário já possui um perfil de contratante");
    if (!corpo.nomeExibicao) return erro("O nome de exibição é obrigatório");
    const c = { enderecos: [], ...corpo, _id: novoId(), usuarioId: usuario._id, metricas: { avaliacaoMediaRecebida: 0, totalAvaliacoes: 0, contratacoesConcluidas: 0, cancelamentos: 0 }, ativo: true, criadoEm: agora(), atualizadoEm: agora() };
    d.contratantes.push(c);
    const u = d.usuarios.find(x => x._id === usuario._id);
    u.perfis = [...new Set([...u.perfis, "contratante"])];
    u.contratanteId = c._id;
    return ok(c, 201);
});
R("PUT", "/contratantes/:id", "auth", ({ d, id, corpo, usuario }) => {
    const c = d.contratantes.find(x => x._id === id && x.usuarioId === usuario._id);
    if (!c) return erro("Contratante não encontrado", 404);
    Object.assign(c, corpo, { atualizadoEm: agora() });
    return ok({ mensagem: "Contratante atualizado" });
});
R("DELETE", "/contratantes/:id", "admin", ({ d, id }) => {
    if (!d.contratantes.some(x => x._id === id)) return erro("Contratante não encontrado", 404);
    if (d.servicos.some(s => s.contratanteId === id)) return erro("Este contratante possui serviços vinculados e não pode ser removido");
    d.contratantes = d.contratantes.filter(x => x._id !== id);
    return ok({ mensagem: "Contratante removido" });
});

/* ---------- Serviços ---------- */
R("GET", "/servicos", "publico", ({ d }) => ok(publicados(d)));
R("POST", "/servicos/filtrar-por-id-da-categoria", "publico", ({ d, corpo }) => lista(publicados(d).filter(s => s.categoria?.id === corpo.id), "serviços"));
R("POST", "/servicos/filtrar-por-nome-da-categoria", "publico", ({ d, corpo }) => lista(publicados(d).filter(s => s.categoria?.nome === corpo.nome), "serviços"));
R("POST", "/servicos/filtrar-por-tags", "publico", ({ d, corpo }) => lista(publicados(d).filter(s => (s.tags ?? []).some(t => (corpo.tags ?? []).includes(t))), "serviços"));
R("POST", "/servicos/filtrar-por-modalidade-de-atendimento", "publico", ({ d, corpo }) => lista(publicados(d).filter(s => s.modalidadeAtendimento === corpo.modalidade), "serviços"));
R("POST", "/servicos/filtrar-por-status-atendimento", "publico", ({ d, corpo }) => lista(publicados(d).filter(s => s.statusAtendimento === corpo.statusAtendimento), "serviços"));
R("POST", "/servicos/filtrar-por-status-publicacao", "admin", ({ d, corpo }) => lista(d.servicos.filter(s => s.ativo && s.statusPublicacao === corpo.statusPublicacao), "serviços"));
R("GET", "/servicos/:id", "publico", ({ d, id }) => {
    const s = publicados(d).find(x => x._id === id);
    return s ? ok(s) : erro("Serviço não encontrado", 404);
});
R("POST", "/servicos", "auth", ({ d, corpo, usuario }) => {
    const contratante = d.contratantes.find(c => c.usuarioId === usuario._id && c.ativo);
    const meuPrestador = d.prestadores.find(p => p.usuarioId === usuario._id && p.ativo);
    // O prestador cadastra um serviço no próprio catálogo: sem contratante e sem atendimento
    const doCatalogo = Boolean(meuPrestador) && (corpo.prestadorId == null || corpo.prestadorId === meuPrestador._id);
    const prestador = doCatalogo ? meuPrestador : d.prestadores.find(p => p._id === corpo.prestadorId);

    if (!corpo.titulo) return erro("Informe o título do serviço");
    if (!corpo.descricao) return erro("Descreva o serviço");
    if (!corpo.categoria?.nome) return erro("Informe a categoria do serviço");
    if (!corpo.modalidadeAtendimento) return erro("Informe a modalidade de atendimento");
    if (!corpo.precificacao?.modelo) return erro("Informe o modelo de precificação");
    if (!doCatalogo) {
        if (!contratante) return erro("Contratante não encontrado ou inativo");
        if (!prestador) return erro("Prestador não encontrado");
        if (prestador.statusVerificacao !== "verificado") return erro("Prestador ainda não foi verificado");
    }

    const s = {
        _id: novoId(), titulo: corpo.titulo, descricao: corpo.descricao, categoria: corpo.categoria, tipoServico: corpo.tipoServico ?? "pontual",
        modalidadeAtendimento: corpo.modalidadeAtendimento, precificacao: { moeda: "BRL", ...corpo.precificacao }, tags: corpo.tags ?? [],
        localAtendimento: corpo.localAtendimento, periodoDesejado: corpo.periodoDesejado,
        prestadorId: prestador._id, contratanteId: doCatalogo ? null : contratante._id, avaliacao: { media: 0, total: 0 }, comentarios: [],
        ativo: true, inativadoEm: null, statusPublicacao: "rascunho", statusAtendimento: "Solicitado", criadoEm: agora(), atualizadoEm: agora()
    };
    d.servicos.push(s);
    return ok(s, 201);
});
R("PUT", "/servicos/:id/feedback", "auth", ({ d, id, corpo }) => {
    const s = d.servicos.find(x => x._id === id && x.ativo);
    if (!s) return erro("Serviço não encontrado", 404);
    if (typeof corpo.nota !== "number" || corpo.nota < 1 || corpo.nota > 5) return erro("A nota precisa ser um número entre 1 e 5");
    if (!corpo.comentario?.texto?.trim()) return erro("Escreva um comentário válido");
    if (s.statusAtendimento !== "Concluído") return erro("Só é possível avaliar um serviço concluído");
    if (s.feedback?.nota != null) return erro("Este serviço já recebeu feedback");

    s.feedback = { nota: corpo.nota, comentario: { texto: corpo.comentario.texto.trim() }, criadoEm: agora() };
    s.avaliacao = { media: corpo.nota, total: 1 };
    s.comentarios.push({ texto: s.feedback.comentario.texto });

    // Recalcula as métricas do prestador, como calcularMediaAvaliacaoPrestador
    const avaliados = d.servicos.filter(x => x.prestadorId === s.prestadorId && typeof x.feedback?.nota === "number");
    const p = d.prestadores.find(x => x._id === s.prestadorId);
    p.metricas.totalAvaliacoes = avaliados.length;
    p.metricas.mediaAvaliacoes = Number((avaliados.reduce((t, x) => t + x.feedback.nota, 0) / avaliados.length).toFixed(2));
    return ok(s);
});
R("PUT", "/servicos/:id/status", "auth", ({ d, id, corpo, usuario }) => {
    const s = d.servicos.find(x => x._id === id && x.ativo);
    if (!s) return erro("Serviço não encontrado", 404);

    const prestador = d.prestadores.find(p => p._id === s.prestadorId);
    const contratante = d.contratantes.find(c => c._id === s.contratanteId);
    const papel = prestador?.usuarioId === usuario._id ? "prestador" : contratante?.usuarioId === usuario._id ? "contratante" : null;

    if (!s.contratanteId) return erro("Este serviço faz parte do catálogo do prestador e não possui atendimento");
    if (!papel) return erro("Você não participa deste serviço", 403);
    if (!TRANSICOES[papel][s.statusAtendimento]?.includes(corpo.statusAtendimento)) {
        return erro(`O ${papel} não pode mudar o serviço de "${s.statusAtendimento}" para "${corpo.statusAtendimento}"`);
    }

    s.statusAtendimento = corpo.statusAtendimento;
    s.atualizadoEm = agora();
    return ok(s);
});
R("PUT", "/servicos/:id/publicacao", "auth", ({ d, id, corpo }) => {
    const s = d.servicos.find(x => x._id === id && x.ativo);
    if (!s) return erro("Serviço não encontrado", 404);
    if (d.prestadores.find(p => p._id === s.prestadorId)?.statusVerificacao !== "verificado") return erro("Somente prestadores ativos e verificados podem publicar serviços");
    if (!["ativo", "pausado", "arquivado"].includes(corpo.statusPublicacao)) return erro("Status de publicação inválido");
    if (s.statusPublicacao === "arquivado") return erro("Serviço arquivado não pode ser reativado");
    s.statusPublicacao = corpo.statusPublicacao;
    s.atualizadoEm = agora();
    return ok(s);
});
R("PUT", "/servicos/:id", "auth", ({ d, id, corpo, usuario }) => {
    const s = d.servicos.find(x => x._id === id && x.ativo);
    if (!s) return erro("Serviço não encontrado", 404);

    // O contratante altera a própria solicitação; o prestador altera o serviço do próprio catálogo
    const dono = s.contratanteId
        ? d.contratantes.find(c => c._id === s.contratanteId)
        : d.prestadores.find(p => p._id === s.prestadorId);

    if (dono?.usuarioId !== usuario._id) return erro("Você não tem permissão para alterar este serviço", 403);
    if (s.statusAtendimento !== "Solicitado") return erro("Só é possível alterar um serviço que ainda está como Solicitado");
    ["titulo", "descricao", "categoria", "tipoServico", "modalidadeAtendimento", "precificacao", "tags", "localAtendimento", "periodoDesejado"].forEach(campo => {
        if (corpo[campo] !== undefined) s[campo] = corpo[campo];
    });
    return ok({ mensagem: "Serviço atualizado" });
});
R("DELETE", "/servicos/:id", "auth", ({ d, id, usuario }) => {
    const s = d.servicos.find(x => x._id === id && x.ativo);
    if (!s) return erro("Serviço não encontrado", 404);

    // O administrador remove qualquer serviço; o prestador remove os próprios, sem atendimento em aberto
    if (!usuario.perfis.includes("admin")) {
        if (d.prestadores.find(p => p._id === s.prestadorId)?.usuarioId !== usuario._id) return erro("Você não tem permissão para acessar este serviço", 403);
        if (s.contratanteId && ["Solicitado", "Aceito"].includes(s.statusAtendimento)) return erro("Este serviço possui um atendimento em aberto. Recuse, cancele ou conclua o atendimento antes de remover");
    }

    if (s.statusAtendimento !== "Solicitado" || s.feedback?.nota != null) {
        s.ativo = false;
        s.inativadoEm = agora();
        return ok({ mensagem: "Serviço inativado com sucesso", servico: s });
    }

    d.servicos = d.servicos.filter(x => x._id !== id);
    return ok({ mensagem: "Serviço removido permanentemente" });
});

export async function responderDemo(metodo, caminho, corpo, token) {
    await new Promise(resolver => setTimeout(resolver, 160));

    const d = carregar();
    const usuario = token?.startsWith("demo.") ? d.usuarios.find(u => u._id === token.slice(5) && u.ativo) : null;

    for (const r of rotas) {
        const m = r.metodo === metodo ? caminho.match(r.re) : null;

        if (!m) {
            continue;
        }

        if (r.nivel !== "publico" && !usuario) {
            return erro("Token não informado", 401);
        }

        if (r.nivel === "admin" && !usuario.perfis.includes("admin")) {
            return erro("Apenas o administrador pode fazer isso", 403);
        }

        const resposta = r.funcao({ d, corpo, id: m[1], usuario });
        salvar(d);
        return resposta;
    }

    return erro("Rota não encontrada", 404);
}
