// O dono recebe o perfil sem o conteúdo dos comprovantes (baixados um a um quando necessário)
export function formatarMeuPerfil(prestador) {
    const p = prestador.toObject ? prestador.toObject() : prestador;

    return {
        ...p,
        certificacoes: p.certificacoes?.map(({ documentoUrl, ...c }) => ({ ...c, temDocumento: Boolean(documentoUrl) }))
    };
}

export function formatarPrestadorPublico(prestador) {
    const p = prestador.toObject ? prestador.toObject() : prestador;

    return {
        _id: p._id,
        tipoPessoa: p.tipoPessoa,
        nomeExibicao: p.nomeExibicao,
        fotoPerfilUrl: p.fotoPerfilUrl,
        biografia: p.biografia,
        categorias: p.categorias,
        especialidades: p.especialidades,
        certificacoes: p.certificacoes?.filter(c => !c.rejeitado).map(c => ({
            nome: c.nome,
            verificado: c.verificado
        })),
        portfolio: p.portfolio,
        disponibilidade: p.disponibilidade,
        statusVerificacao: p.statusVerificacao,
        verificado: p.statusVerificacao === "verificado",
        metricas: {
            mediaAvaliacoes: p.metricas?.mediaAvaliacoes,
            totalAvaliacoes: p.metricas?.totalAvaliacoes,
            servicosConcluidos: p.metricas?.servicosConcluidos
        },
        endereco: p.endereco ? {
            cidade: p.endereco.cidade,
            estado: p.endereco.estado
        } : undefined
    };
}

export function formatarContratantePublico(contratante) {
    const c = contratante.toObject ? contratante.toObject() : contratante;

    return {
        _id: c._id,
        tipoPessoa: c.tipoPessoa,
        nomeExibicao: c.nomeExibicao,
        fotoPerfilUrl: c.fotoPerfilUrl,
        metricas: {
            contratacoesConcluidas: c.metricas?.contratacoesConcluidas
        }
    };
}

export function formatarUsuarioDetalhado(usuario) {
    const u = usuario.toObject ? usuario.toObject() : usuario;

    return {
        _id: u._id,
        nome: u.nome,
        email: u.email,
        fotoPerfilUrl: u.fotoPerfilUrl,
        perfis: u.perfis ?? [],
        ativo: u.ativo,
        criadoEm: u.criadoEm
    };
}

export function formatarUsuarioPublico(usuario) {
    const u = usuario.toObject ? usuario.toObject() : usuario;

    return {
        _id: u._id,
        nome: u.nome,
        fotoPerfilUrl: u.fotoPerfilUrl
    };
}
