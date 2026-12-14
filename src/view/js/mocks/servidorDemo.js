// Servidor de demonstração: responde às MESMAS rotas da API usando dados no navegador.
// Só é carregado quando CONFIG.MODO_DEMO é true. Não substitui o back end real.
import { semente } from "./dados.js";

const CHAVE = "demo_db_v3";

function carregar() {
    const salvo = localStorage.getItem(CHAVE);

    if (salvo) {
        return comIds(JSON.parse(salvo));
    }

    const inicial = comIds(semente());
    localStorage.setItem(CHAVE, JSON.stringify(inicial));
    return inicial;
}

// O banco real dá um _id a cada certificação; o demo faz o mesmo
function comIds(d) {
    d.prestadores.forEach(p => p.certificacoes?.forEach(c => c._id ||= novoId()));
    return d;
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
    certificacoes: p.certificacoes?.filter(c => !c.rejeitado).map(c => ({ nome: c.nome, verificado: c.verificado })),
    portfolio: p.portfolio, disponibilidade: p.disponibilidade,
    statusVerificacao: p.statusVerificacao, verificado: p.statusVerificacao === "verificado",
    metricas: { mediaAvaliacoes: p.metricas?.mediaAvaliacoes, totalAvaliacoes: p.metricas?.totalAvaliacoes, servicosConcluidos: p.metricas?.servicosConcluidos },
    endereco: p.endereco ? { cidade: p.endereco.cidade, estado: p.endereco.estado } : undefined
});
const contratantePublico = (c) => ({
    _id: c._id, tipoPessoa: c.tipoPessoa, nomeExibicao: c.nomeExibicao, fotoPerfilUrl: c.fotoPerfilUrl,
    metricas: { contratacoesConcluidas: c.metricas?.contratacoesConcluidas }
});
const usuarioPublico = (u) => ({ _id: u._id, nome: u.nome, email: u.email, fotoPerfilUrl: u.fotoPerfilUrl, perfis: u.perfis ?? [], ativo: u.ativo, criadoEm: u.criadoEm });

// Todos os prestadores ativos são listados; a resposta indica quem está verificado
const visiveis = (d) => d.prestadores.filter(p => p.ativo);
const publicados = (d) => d.servicos.filter(s => s.ativo && s.statusPublicacao === "ativo");

const TRANSICOES = {
    prestador: { "Solicitado": ["Aceito", "Cancelado"], "Aceito": ["Em andamento", "Cancelado"], "Em andamento": ["Concluído"] },
    contratante: { "Solicitado": ["Cancelado"], "Aceito": ["Cancelado"] }
};

const rotas = [];

// nivel: "publico" | "auth" | "admin"
function R(metodo, caminho, nivel, funcao) {
    rotas.push({ metodo, nivel, funcao, re: new RegExp("^" + caminho.replace(/:\w+/g, "([^/]+)") + "$"), nomes: [...caminho.matchAll(/:(\w+)/g)].map(x => x[1]) });
}

/* ---------- Autenticação ---------- */
R("POST", "/cadastro", "publico", ({ d, corpo }) => {
    if (!corpo.nome) return erro("O nome é obrigatório");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(corpo.email ?? "")) return erro("Informe um e-mail válido");
    if ((corpo.senha ?? "").length < 8) return erro("A senha precisa ter pelo menos 8 caracteres");
    if (!/\p{Lu}/u.test(corpo.senha)) return erro("A senha precisa ter pelo menos uma letra maiúscula");
    if (!/\p{N}/u.test(corpo.senha)) return erro("A senha precisa ter pelo menos um número");
    if (!/[^\p{L}\p{N}\s]/u.test(corpo.senha)) return erro("A senha precisa ter pelo menos um caractere especial");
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
    if (corpo.email && corpo.email.toLowerCase() !== u.email && id === usuario._id && !usuario.perfis.includes("admin")) {
        if (!corpo.senhaAtual) return erro("Informe a sua senha para confirmar");
        return ok({ mensagem: `Dados atualizados. Enviamos um link para ${corpo.email.toLowerCase()}: o e-mail da conta só muda depois que você confirmar.`, emailPendente: corpo.email.toLowerCase(), emailEnviado: true });
    }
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

/* ---------- Identidade dos perfis (espelha as regras da API) ---------- */
// PF: CPF no documento e nome completo | PJ: CNPJ no documento e CPF do responsável legal.
// Nome de exibição vazio copia o nome formal.
function identidadeDemo(corpo, atual = {}) {
    const m = { ...atual, ...corpo };
    const tipo = m.tipoPessoa;
    const doc = String(m.documento ?? "").replace(/\D/g, "");

    if (tipo !== "PF" && tipo !== "PJ") return { erro: "Escolha o tipo de perfil: pessoa física (PF) ou pessoa jurídica (PJ)" };
    if (tipo === "PF" && doc.length !== 11) return { erro: "Pessoa física (PF) deve informar um CPF válido" };
    if (tipo === "PJ" && doc.length !== 14) return { erro: "Pessoa jurídica (PJ) deve informar um CNPJ válido" };

    const nome = String(m.razaoSocialOuNomeCompleto ?? "").trim();

    if (!nome) return { erro: tipo === "PF" ? "O nome completo é obrigatório" : "A razão social é obrigatória" };
    if (tipo === "PF" && /\d/.test(nome)) return { erro: "O nome completo não pode conter números" };
    if (tipo === "PF" && nome.split(/\s+/).length < 2) return { erro: "Informe o nome completo, com nome e sobrenome" };
    if (tipo === "PJ" && !String(m.cpfResponsavel ?? "").replace(/\D/g, "")) return { erro: "Informe o CPF do responsável legal" };

    return {
        campos: {
            tipoPessoa: tipo,
            documento: doc,
            razaoSocialOuNomeCompleto: nome,
            nomeExibicao: String(m.nomeExibicao ?? "").trim() || nome,
            cpfResponsavel: tipo === "PJ" ? String(m.cpfResponsavel).replace(/\D/g, "") : null
        }
    };
}

/* ---------- Prestadores ---------- */
R("GET", "/prestadores/meu-perfil", "auth", ({ d, usuario }) => {
    const p = d.prestadores.find(x => x.usuarioId === usuario._id && x.ativo);
    return p ? ok({ ...p, certificacoes: p.certificacoes?.map(({ documentoUrl, ...c }) => ({ ...c, temDocumento: Boolean(documentoUrl) })) }) : erro("Perfil de prestador não encontrado", 404);
});
R("GET", "/prestadores", "publico", ({ d }) => ok(visiveis(d).map(prestadorPublico)));
const situacaoDemo = (c) => c.verificado ? "aprovada" : c.rejeitado ? "rejeitada" : "pendente";
const acharCertificacao = (d, id, certificacaoId) => {
    const p = d.prestadores.find(x => x._id === id && x.ativo);
    return { p, c: p?.certificacoes?.find(x => x._id === certificacaoId) };
};
R("GET", "/prestadores/certificacoes", "admin", ({ d }) => ok(visiveis(d).flatMap(p => (p.certificacoes ?? []).map(({ documentoUrl, ...c }) => ({
    ...c, prestadorId: p._id, prestadorNome: p.nomeExibicao, temDocumento: Boolean(documentoUrl), documentoEnviadoEm: c.documentoEnviadoEm ?? null, situacao: situacaoDemo(c)
})))));
R("GET", "/prestadores/:id/certificacoes/:certificacaoId/documento", "auth", ({ d, id, certificacaoId, usuario }) => {
    const { p, c } = acharCertificacao(d, id, certificacaoId);
    const podeVer = p && (p.usuarioId === usuario._id || usuario.perfis.includes("admin"));
    return podeVer && c?.documentoUrl ? ok({ documento: c.documentoUrl }) : erro("Comprovante não encontrado", 404);
});
R("PUT", "/prestadores/:id/certificacoes/:certificacaoId/documento", "auth", ({ d, id, certificacaoId, corpo, usuario }) => {
    const { p, c } = acharCertificacao(d, id, certificacaoId);
    if (!c || p.usuarioId !== usuario._id) return erro("Certificação não encontrada", 404);
    Object.assign(c, { documentoUrl: corpo.documento, documentoEnviadoEm: agora(), verificado: false, rejeitado: false, motivoRejeicao: "" });
    return ok({ mensagem: "Comprovante enviado" });
});
R("PUT", "/prestadores/:id/certificacoes/:certificacaoId", "admin", ({ d, id, certificacaoId, corpo }) => {
    const { c } = acharCertificacao(d, id, certificacaoId);
    if (!c || (c.documentoEnviadoEm ?? null) !== (corpo.documentoEnviadoEm ?? null)) return erro("Certificação não encontrada ou alterada pelo prestador. Recarregue a lista.", 404);
    if (corpo.situacao === "rejeitada" && !corpo.motivo?.trim()) return erro("Informe o motivo da rejeição");
    Object.assign(c, { verificado: corpo.situacao === "aprovada", rejeitado: corpo.situacao === "rejeitada", motivoRejeicao: corpo.situacao === "rejeitada" ? corpo.motivo.trim() : "" });
    return ok({ mensagem: "Certificação atualizada" });
});
R("GET", "/prestadores/:id", "publico", ({ d, id }) => {
    const p = visiveis(d).find(x => x._id === id);
    return p ? ok(prestadorPublico(p)) : erro("Prestador não encontrado", 404);
});
R("GET", "/prestadores/:id/avaliacoes", "publico", ({ d, id }) => {
    if (!visiveis(d).some(x => x._id === id)) return erro("Prestador não encontrado", 404);
    return ok(d.servicos.filter(s => s.prestadorId === id && typeof s.feedback?.nota === "number")
        .map(s => ({ nota: s.feedback.nota, comentario: s.feedback.comentario?.texto, criadoEm: s.feedback.criadoEm, editadoEm: s.feedback.editadoEm, ocultadoEm: s.feedback.ocultadoEm, categoria: s.categoria?.nome }))
        .sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm)));
});
R("POST", "/prestadores/ativos", "publico", ({ d }) => lista(visiveis(d).map(prestadorPublico), "prestadores"));
R("POST", "/prestadores/filtrar-por-tipo-pessoa", "publico", ({ d, corpo }) => lista(visiveis(d).filter(p => p.tipoPessoa === corpo.tipoPessoa).map(prestadorPublico), "prestadores"));
R("POST", "/prestadores/filtrar-por-id-da-categoria", "publico", ({ d, corpo }) => lista(visiveis(d).filter(p => p.categorias.some(c => c.id === corpo.id)).map(prestadorPublico), "prestadores"));
R("POST", "/prestadores/filtrar-por-nome-da-categoria", "publico", ({ d, corpo }) => lista(visiveis(d).filter(p => p.categorias.some(c => c.nome === corpo.nome)).map(prestadorPublico), "prestadores"));
R("POST", "/prestadores", "auth", ({ d, corpo, usuario }) => {
    if (d.prestadores.some(p => p.usuarioId === usuario._id)) return erro("Este usuário já possui um perfil de prestador");
    const identidade = identidadeDemo(corpo);
    if (identidade.erro) return erro(identidade.erro);
    const p = { ...corpo, ...identidade.campos, _id: novoId(), usuarioId: usuario._id, statusVerificacao: "pendente", metricas: { mediaAvaliacoes: 0, totalAvaliacoes: 0, servicosConcluidos: 0 }, ativo: true, criadoEm: agora(), atualizadoEm: agora() };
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
    const camposIdentidade = ["tipoPessoa", "documento", "razaoSocialOuNomeCompleto", "nomeExibicao", "cpfResponsavel"];
    let identidade = {};
    if (camposIdentidade.some(c => corpo[c] !== undefined)) {
        const r = identidadeDemo(corpo, p);
        if (r.erro) return erro(r.erro);
        identidade = r.campos;
    }
    // Comprovante e situação da certificação não vêm do formulário do perfil
    const certificacoes = corpo.certificacoes?.map(item => {
        const antiga = p.certificacoes?.find(c => c._id === item._id);
        const igual = antiga && antiga.nome === item.nome?.trim() && (antiga.codigoRegistro ?? "") === (item.codigoRegistro?.trim() ?? "");
        return { _id: antiga?._id ?? novoId(), nome: item.nome?.trim(), codigoRegistro: item.codigoRegistro?.trim(),
            documentoUrl: antiga?.documentoUrl, documentoEnviadoEm: antiga?.documentoEnviadoEm,
            verificado: Boolean(igual && antiga.verificado), rejeitado: Boolean(igual && antiga.rejeitado), motivoRejeicao: igual ? antiga.motivoRejeicao : "" };
    });
    Object.assign(p, corpo, identidade, certificacoes ? { certificacoes } : {}, { atualizadoEm: agora() });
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
    const identidade = identidadeDemo(corpo);
    if (identidade.erro) return erro(identidade.erro);
    const c = { enderecos: [], ...corpo, ...identidade.campos, _id: novoId(), usuarioId: usuario._id, metricas: { contratacoesConcluidas: 0, cancelamentos: 0 }, ativo: true, criadoEm: agora(), atualizadoEm: agora() };
    d.contratantes.push(c);
    const u = d.usuarios.find(x => x._id === usuario._id);
    u.perfis = [...new Set([...u.perfis, "contratante"])];
    u.contratanteId = c._id;
    return ok(c, 201);
});
R("PUT", "/contratantes/:id", "auth", ({ d, id, corpo, usuario }) => {
    const c = d.contratantes.find(x => x._id === id && x.usuarioId === usuario._id);
    if (!c) return erro("Contratante não encontrado", 404);
    const camposIdentidade = ["tipoPessoa", "documento", "razaoSocialOuNomeCompleto", "nomeExibicao", "cpfResponsavel"];
    let identidade = {};
    if (camposIdentidade.some(x => corpo[x] !== undefined)) {
        const r = identidadeDemo(corpo, c);
        if (r.erro) return erro(r.erro);
        identidade = r.campos;
    }
    Object.assign(c, corpo, identidade, { atualizadoEm: agora() });
    return ok({ mensagem: "Contratante atualizado" });
});
R("DELETE", "/contratantes/:id", "admin", ({ d, id }) => {
    if (!d.contratantes.some(x => x._id === id)) return erro("Contratante não encontrado", 404);
    if (d.servicos.some(s => s.contratanteId === id)) return erro("Este contratante possui serviços vinculados e não pode ser removido");
    d.contratantes = d.contratantes.filter(x => x._id !== id);
    return ok({ mensagem: "Contratante removido" });
});

/* ---------- Serviços ---------- */
// Mesmo formato da API real (servicoRepository.listarAtendimentosAdmin): prestador, contratante e autor das alterações
// populados, do atendimento atualizado mais recentemente para o mais antigo
R("GET", "/atendimentos", "admin", ({ d, query }) => {
    const nomeDe = (lista, id, campo = "nomeExibicao") => {
        const item = lista.find(x => x._id === id);
        return item ? { _id: item._id, [campo]: item[campo] } : id;
    };

    return ok(d.servicos.filter(s => s.ativo && s.contratanteId && (!query.status || s.statusAtendimento === query.status))
        .sort((a, b) => new Date(b.atualizadoEm ?? b.criadoEm) - new Date(a.atualizadoEm ?? a.criadoEm))
        .map(s => ({
            ...s,
            prestadorId: nomeDe(d.prestadores, s.prestadorId),
            contratanteId: nomeDe(d.contratantes, s.contratanteId),
            historicoAtendimento: (s.historicoAtendimento ?? []).map(h => ({ ...h, alteradoPor: nomeDe(d.usuarios, h.alteradoPor, "nome") }))
        })));
});
R("PUT", "/atendimentos/:id/status", "admin", ({ d, id, corpo, usuario }) => {
    const s = d.servicos.find(x => x._id === id && x.ativo && x.contratanteId);
    if (!s) return erro("Atendimento não encontrado", 404);
    if (!Array.isArray(s.historicoAtendimento)) s.historicoAtendimento = [];
    if (typeof corpo.justificativa !== "string" || corpo.justificativa.trim().length < 10) return erro("Informe uma justificativa com pelo menos 10 caracteres");
    if (["Concluído", "Cancelado"].includes(s.statusAtendimento)) return erro("Atendimentos finalizados não podem ser alterados");
    if (!["Solicitado", "Aceito", "Em andamento", "Concluído", "Cancelado"].includes(corpo.statusAtendimento)) return erro("Status de atendimento inválido");
    s.historicoAtendimento.push({ statusAnterior: s.statusAtendimento, statusNovo: corpo.statusAtendimento, alteradoPor: usuario._id, papel: "admin", justificativa: corpo.justificativa.trim(), criadoEm: agora() });
    s.statusAtendimento = corpo.statusAtendimento;
    s.atualizadoEm = agora();
    return ok(s);
});
R("GET", "/servicos", "publico", ({ d }) => ok(publicados(d)));
R("POST", "/servicos/filtrar-por-id-da-categoria", "publico", ({ d, corpo }) => lista(publicados(d).filter(s => s.categoria?.id === corpo.id), "serviços"));
R("POST", "/servicos/filtrar-por-nome-da-categoria", "publico", ({ d, corpo }) => lista(publicados(d).filter(s => s.categoria?.nome === corpo.nome), "serviços"));
R("POST", "/servicos/filtrar-por-tags", "publico", ({ d, corpo }) => lista(publicados(d).filter(s => (s.tags ?? []).some(t => (corpo.tags ?? []).includes(t))), "serviços"));
R("POST", "/servicos/filtrar-por-modalidade-de-atendimento", "publico", ({ d, corpo }) => lista(publicados(d).filter(s => s.modalidadeAtendimento === corpo.modalidade), "serviços"));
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
        if (prestador.statusVerificacao === "rejeitado") return erro("Prestador não está disponível para receber solicitações");
    }

    const s = {
        _id: novoId(), titulo: corpo.titulo, descricao: corpo.descricao, categoria: corpo.categoria, tipoServico: corpo.tipoServico ?? "pontual",
        modalidadeAtendimento: corpo.modalidadeAtendimento, precificacao: { moeda: "BRL", ...corpo.precificacao }, tags: corpo.tags ?? [],
        localAtendimento: corpo.localAtendimento, periodoDesejado: corpo.periodoDesejado,
        prestadorId: prestador._id, contratanteId: doCatalogo ? null : contratante._id,
        ativo: true, inativadoEm: null, statusPublicacao: "rascunho", statusAtendimento: "Solicitado", historicoAtendimento: doCatalogo ? [] : [{ statusNovo: "Solicitado", papel: "sistema", criadoEm: agora() }], criadoEm: agora(), atualizadoEm: agora()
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

    // Recalcula as métricas do prestador, como calcularMediaAvaliacaoPrestador
    const avaliados = d.servicos.filter(x => x.prestadorId === s.prestadorId && typeof x.feedback?.nota === "number");
    const p = d.prestadores.find(x => x._id === s.prestadorId);
    p.metricas.totalAvaliacoes = avaliados.length;
    p.metricas.mediaAvaliacoes = Number((avaliados.reduce((t, x) => t + x.feedback.nota, 0) / avaliados.length).toFixed(2));
    return ok(s);
});
const recalcularMedia = (d, prestadorId) => {
    const avaliados = d.servicos.filter(x => x.prestadorId === prestadorId && typeof x.feedback?.nota === "number");
    d.prestadores.find(x => x._id === prestadorId).metricas.mediaAvaliacoes =
        Number((avaliados.reduce((t, x) => t + x.feedback.nota, 0) / avaliados.length).toFixed(2));
};
R("PUT", "/servicos/:id/feedback/edicao", "auth", ({ d, id, corpo, usuario }) => {
    const s = d.servicos.find(x => x._id === id && x.ativo);
    if (!s) return erro("Serviço não encontrado", 404);
    if (d.contratantes.find(c => c._id === s.contratanteId)?.usuarioId !== usuario._id) return erro("Você não tem permissão para acessar este serviço", 403);
    if (typeof corpo.nota !== "number" || corpo.nota < 1 || corpo.nota > 5) return erro("A nota precisa ser um número entre 1 e 5");
    if (!s.feedback || s.feedback.ocultadoEm || Date.now() - new Date(s.feedback.criadoEm) > 7 * 86400000) return erro("A avaliação só pode ser alterada em até 7 dias e se não tiver sido moderada");
    s.feedback = { ...s.feedback, nota: corpo.nota, comentario: { texto: String(corpo.comentario?.texto ?? "").trim() }, editadoEm: agora() };
    recalcularMedia(d, s.prestadorId);
    return ok(s);
});
R("GET", "/servicos/:id/feedback", "admin", ({ d, id }) => {
    const s = d.servicos.find(x => x._id === id);
    return s ? ok({ titulo: s.titulo, feedback: s.feedback ?? null }) : erro("Serviço não encontrado", 404);
});
R("PUT", "/servicos/:id/feedback/moderacao", "admin", ({ d, id, corpo }) => {
    const s = d.servicos.find(x => x._id === id);
    if (!s?.feedback?.comentario?.texto) return erro("Este serviço não possui comentário para ocultar");
    if (String(corpo.motivo ?? "").trim().length < 10) return erro("Informe o motivo com pelo menos 10 caracteres");
    s.feedback = { ...s.feedback, comentario: { texto: "" }, ocultadoEm: agora() };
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

    s.historicoAtendimento ??= [];
    s.historicoAtendimento.push({ statusAnterior: s.statusAtendimento, statusNovo: corpo.statusAtendimento, alteradoPor: usuario._id, papel, criadoEm: agora() });
    s.statusAtendimento = corpo.statusAtendimento;
    s.atualizadoEm = agora();
    return ok(s);
});
R("PUT", "/servicos/:id/publicacao", "auth", ({ d, id, corpo }) => {
    const s = d.servicos.find(x => x._id === id && x.ativo);
    if (!s) return erro("Serviço não encontrado", 404);
    const dono = d.prestadores.find(p => p._id === s.prestadorId);
    if (!dono || dono.statusVerificacao === "rejeitado") return erro("Somente prestadores ativos e não rejeitados podem publicar serviços");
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
    const dono = s.contratanteId ? d.contratantes.find(c => c._id === s.contratanteId) : d.prestadores.find(p => p._id === s.prestadorId);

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

    if (s.contratanteId && s.statusAtendimento === "Concluído") return erro("Um serviço concluído não pode ser removido");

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
    const url = new URL(caminho, location.origin);
    const caminhoBase = url.pathname;
    const query = Object.fromEntries(url.searchParams.entries());

    for (const r of rotas) {
        const m = r.metodo === metodo ? caminhoBase.match(r.re) : null;

        if (!m) {
            continue;
        }

        if (r.nivel !== "publico" && !usuario) {
            return erro("Token não informado", 401);
        }

        if (r.nivel === "admin" && !usuario.perfis.includes("admin")) {
            return erro("Apenas o administrador pode fazer isso", 403);
        }

        const parametros = Object.fromEntries(r.nomes.map((nome, i) => [nome, m[i + 1]]));
        const resposta = r.funcao({ d, corpo, usuario, query, ...parametros });
        comIds(d);
        salvar(d);
        return resposta;
    }

    return erro("Rota não encontrada", 404);
}