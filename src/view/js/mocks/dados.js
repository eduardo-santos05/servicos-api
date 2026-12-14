// Dados de exemplo do modo demonstração (mesmas chaves dos Models do back end)
const id = (prefixo, n) => `64${prefixo}${String(n).padStart(21, "0")}`;
const dias = (n) => new Date(Date.now() - n * 86400000).toISOString();

const SEMANA_COMERCIAL = [1, 2, 3, 4, 5].map(diaSemana => ({ diaSemana, horaInicio: "08:00", horaFim: "18:00" }));

// [nome, categoria, especialidades, cidade, estado, média, avaliações, concluídos, biografia]
const PRESTADORES = [
    ["Ana Ribeiro Elétrica", "Elétrica", ["Instalações residenciais", "Quadros de energia", "Iluminação"], "São Paulo", "SP", 4.9, 38, 112, "Eletricista com 12 anos de experiência em instalações residenciais e comerciais, com foco em segurança e acabamento."],
    ["Carlos Menezes Hidráulica", "Hidráulica", ["Vazamentos", "Aquecedores", "Desentupimento"], "São Paulo", "SP", 4.7, 26, 84, "Encanador especializado em detecção de vazamentos e manutenção de aquecedores a gás."],
    ["Studio Limpa Mais", "Limpeza", ["Pós-obra", "Escritórios", "Limpeza pesada"], "Campinas", "SP", 4.8, 54, 201, "Equipe treinada para limpeza residencial e corporativa, com produtos próprios e seguro."],
    ["Juliana Prado Pinturas", "Pintura", ["Pintura interna", "Textura", "Fachadas"], "Rio de Janeiro", "RJ", 4.6, 19, 47, "Pintora com portfólio em apartamentos e lojas. Trabalho limpo e prazo cumprido."],
    ["Construtora Bento & Filhos", "Reformas", ["Banheiros", "Cozinhas", "Drywall"], "Belo Horizonte", "MG", 4.5, 31, 66, "Reformas completas com projeto, orçamento detalhado e acompanhamento semanal."],
    ["Rafael Tech Suporte", "Tecnologia", ["Redes", "Manutenção de computadores", "Automação"], "Curitiba", "PR", 4.9, 42, 150, "Suporte técnico para empresas e residências: redes, backup e automação."],
    ["Verde Vivo Jardinagem", "Jardinagem", ["Paisagismo", "Poda", "Irrigação"], "Campinas", "SP", 4.4, 15, 39, "Projetos de paisagismo e manutenção mensal de jardins."],
    ["Prof. Marcos Lima", "Aulas particulares", ["Matemática", "Física", "Reforço escolar"], "Rio de Janeiro", "RJ", 4.8, 22, 95, "Professor de exatas para ensino médio e vestibulares, presencial ou remoto."]
];

// Restante do catálogo (mesmos nomes de src/config/categoriasPadrao.js)
const OUTRAS_CATEGORIAS = [
    "Alvenaria e construção",
    "Marcenaria",
    "Serralheria",
    "Vidraçaria",
    "Gesso e drywall",
    "Pisos e revestimentos",
    "Telhados e calhas",
    "Chaveiro",
    "Montagem de móveis",
    "Ar-condicionado e refrigeração",
    "Eletrodomésticos",
    "Segurança eletrônica",
    "Energia solar",
    "Dedetização",
    "Piscinas",
    "Mudanças e fretes",
    "Serviços automotivos",
    "Desenvolvimento de sites e sistemas",
    "Design gráfico",
    "Marketing digital",
    "Fotografia e vídeo",
    "Eventos e festas",
    "Alimentação e buffet",
    "Idiomas e tradução",
    "Música",
    "Beleza e estética",
    "Saúde e bem-estar",
    "Atividade física",
    "Cuidado de pessoas",
    "Pet",
    "Costura e ajustes",
    "Arquitetura e engenharia",
    "Consultoria contábil e financeira",
    "Serviços jurídicos"
];

export function semente() {
    const usuarios = [
        { _id: id("a", 1), nome: "Mariana Costa", email: "contratante@demo.com", perfis: ["contratante"], contratanteId: id("c", 1), prestadorId: null, ativo: true, criadoEm: dias(120) },
        { _id: id("a", 2), nome: "Ana Ribeiro", email: "prestador@demo.com", perfis: ["prestador"], contratanteId: null, prestadorId: id("b", 1), ativo: true, criadoEm: dias(200) },
        { _id: id("a", 3), nome: "Equipe Administrativa", email: "admin@demo.com", perfis: ["admin"], contratanteId: null, prestadorId: null, ativo: true, criadoEm: dias(400) }
    ];

    const prestadores = PRESTADORES.map(([nome, categoria, especialidades, cidade, estado, media, total, concluidos, biografia], i) => {
        const n = i + 1;

        if (n > 1) {
            usuarios.push({ _id: id("a", n + 2), nome: nome.replace(/ (Elétrica|Hidráulica|Pinturas|Tech Suporte)$/, ""), email: `prestador${n}@demo.com`, perfis: ["prestador"], contratanteId: null, prestadorId: id("b", n), ativo: true, criadoEm: dias(60 + n * 9) });
        }

        const ehPJ = nome.includes("Studio") || nome.includes("Construtora") || nome.includes("Verde");

        return {
            _id: id("b", n),
            usuarioId: id("a", n === 1 ? 2 : n + 2),
            tipoPessoa: ehPJ ? "PJ" : "PF",
            nomeExibicao: nome,
            razaoSocialOuNomeCompleto: nome,
            // PF: CPF | PJ: CNPJ e CPF do responsável legal
            documento: ehPJ ? "11222333000181" : "52998224725",
            cpfResponsavel: ehPJ ? "52998224725" : null,
            biografia,
            fotoPerfilUrl: "",
            contato: { telefone: "(11) 90000-000" + n, whatsapp: "(11) 90000-000" + n, emailComercial: `contato${n}@demo.com` },
            endereco: { cep: "01000-000", logradouro: "Rua das Flores", numero: String(100 + n), bairro: "Centro", cidade, estado },
            categorias: [{ id: id("d", n), nome: categoria }],
            especialidades,
            certificacoes: [
                { nome: `Certificação profissional em ${categoria}`, codigoRegistro: `REG-${1000 + n}`, verificado: true },
                { nome: "Curso de atendimento ao cliente", codigoRegistro: "", verificado: false }
            ],
            portfolio: [
                { titulo: `Projeto ${categoria} residencial`, descricao: "Serviço completo entregue dentro do prazo combinado.", imagemUrl: "" },
                { titulo: `Atendimento ${categoria} comercial`, descricao: "Execução em horário alternativo para não interromper o funcionamento.", imagemUrl: "" },
                { titulo: "Manutenção preventiva", descricao: "Contrato mensal de acompanhamento.", imagemUrl: "" }
            ],
            disponibilidade: { aceitaUrgencia: n % 2 === 1, diasTrabalho: n % 3 === 0 ? [...SEMANA_COMERCIAL, { diaSemana: 6, horaInicio: "09:00", horaFim: "13:00" }] : SEMANA_COMERCIAL },
            // O sétimo prestador fica pendente para demonstrar a indicação de "não verificado"
            statusVerificacao: n === 7 ? "pendente" : "verificado",
            metricas: { mediaAvaliacoes: media, totalAvaliacoes: total, servicosConcluidos: concluidos },
            ativo: true,
            criadoEm: dias(60 + n * 9),
            atualizadoEm: dias(n)
        };
    });

    const contratantes = [{
        _id: id("c", 1),
        usuarioId: id("a", 1),
        tipoPessoa: "PF",
        nomeExibicao: "Mariana Costa",
        razaoSocialOuNomeCompleto: "Mariana Almeida Costa",
        documento: "52998224725",
        fotoPerfilUrl: "",
        contato: { telefone: "(11) 98888-7777", whatsapp: "(11) 98888-7777", emailFaturamento: "mariana@demo.com" },
        enderecos: [{ apelido: "Casa", principal: true, cep: "04567-000", logradouro: "Av. Paulista", numero: "1500", bairro: "Bela Vista", cidade: "São Paulo", estado: "SP" }],
        metricas: { contratacoesConcluidas: 7, cancelamentos: 1 },
        ativo: true,
        criadoEm: dias(120),
        atualizadoEm: dias(3)
    }];

    // [prestador, título, status, dias atrás, modelo, preço em centavos, modalidade, nota, comentário]
    const servicos = [
        [1, "Troca do quadro de energia", "Solicitado", 1, "sob_orcamento", null, "presencial"],
        [1, "Instalação de luminárias na sala", "Aceito", 4, "fixo", 28000, "presencial"],
        [1, "Revisão elétrica do apartamento", "Concluído", 20, "por_hora", 12000, "presencial", 5, "Atendimento pontual e muito cuidadoso. Recomendo!"],
        [1, "Instalação de tomadas 220V", "Concluído", 35, "fixo", 18000, "presencial"],
        [2, "Reparo de vazamento na cozinha", "Concluído", 48, "fixo", 22000, "presencial", 4, "Resolveu rápido, só atrasou um pouco na chegada."],
        [6, "Configuração de rede Wi-Fi", "Aceito", 6, "fixo", 15000, "hibrido"],
        [3, "Limpeza pós-obra", "Cancelado", 15, "por_m2", 1200, "presencial"],
        [1, "Projeto de iluminação externa", "Cancelado", 60, "sob_orcamento", null, "presencial"]
    ].map(([p, titulo, statusAtendimento, atras, modelo, precoBase, modalidadeAtendimento, nota, comentario], i) => ({
        _id: id("e", i + 1),
        titulo,
        descricao: `${titulo} em imóvel residencial.`,
        localAtendimento: modalidadeAtendimento === "remoto" ? undefined : "Av. Paulista, 1500 - São Paulo/SP",
        periodoDesejado: "Manhã, em dia útil",
        categoria: { id: id("d", p), nome: PRESTADORES[p - 1][1] },
        tipoServico: "pontual",
        modalidadeAtendimento,
        precificacao: { modelo, precoBase: precoBase ?? undefined, moeda: "BRL", duracaoEstimadaMinutos: 120 },
        prestadorId: id("b", p),
        contratanteId: id("c", 1),
        tags: [PRESTADORES[p - 1][1].toLowerCase()],
        feedback: nota ? { nota, comentario: { texto: comentario }, criadoEm: dias(atras - 2) } : undefined,
        avaliacao: { media: nota ?? 0, total: nota ? 1 : 0 },
        comentarios: nota ? [{ texto: comentario }] : [],
        ativo: true,
        inativadoEm: null,
        statusPublicacao: "ativo",
        statusAtendimento,
        criadoEm: dias(atras),
        atualizadoEm: dias(Math.max(atras - 2, 0))
    }));

    // Serviço cadastrado pelo próprio prestador (catálogo): sem contratante e sem atendimento
    servicos.push({
        _id: id("e", 99),
        titulo: "Visita técnica e diagnóstico elétrico",
        descricao: "Avaliação completa da instalação elétrica, com relatório e orçamento dos reparos necessários.",
        categoria: { id: id("d", 1), nome: PRESTADORES[0][1] },
        tipoServico: "pontual",
        modalidadeAtendimento: "presencial",
        precificacao: { modelo: "fixo", precoBase: 15000, moeda: "BRL", duracaoEstimadaMinutos: 60 },
        prestadorId: id("b", 1),
        contratanteId: null,
        tags: ["elétrica", "diagnóstico"],
        ativo: true,
        inativadoEm: null,
        statusPublicacao: "ativo",
        statusAtendimento: "Solicitado",
        criadoEm: dias(10),
        atualizadoEm: dias(10)
    });

    const notificacoes = [
        { _id: "n1", titulo: "Solicitação aceita", texto: "Rafael Tech Suporte aceitou a solicitação \"Configuração de rede Wi-Fi\".", evento: "Solicitação", criadoEm: dias(0.1), lida: false, link: "pages/contratante/contratacoes.html" },
        { _id: "n2", titulo: "Nova solicitação recebida", texto: "Você recebeu a solicitação \"Troca do quadro de energia\".", evento: "Solicitação", criadoEm: dias(1), lida: false, link: "pages/prestador/solicitacoes.html" },
        { _id: "n3", titulo: "Serviço concluído", texto: "\"Instalação de tomadas 220V\" foi concluído. Que tal avaliar?", evento: "Avaliação", criadoEm: dias(3), lida: true, link: "pages/contratante/avaliacoes.html" },
        { _id: "n4", titulo: "Perfil verificado", texto: "Seu perfil profissional foi verificado pela equipe.", evento: "Conta", criadoEm: dias(12), lida: true, link: "pages/prestador/perfil.html" }
    ];

    // As primeiras são as dos prestadores de exemplo (mesma ordem, mesmos ids)
    const nomesCategorias = [...PRESTADORES.map(([, nome]) => nome), ...OUTRAS_CATEGORIAS];
    const categorias = nomesCategorias.map((nome, i) => ({ _id: id("d", i + 1), nome, descricao: `Serviços de ${nome.toLowerCase()}`, ativo: true }));

    const denuncias = [
        { _id: "d1", denuncianteId: id("a", 1), denunciante: "Mariana Costa", denunciado: "Studio Limpa Mais", descricao: "O prestador não compareceu no horário combinado e não avisou.", status: "Aberta", criadoEm: dias(2), providencia: "" },
        { _id: "d2", denuncianteId: id("a", 2), denunciante: "Ana Ribeiro", denunciado: "Mariana Costa", descricao: "Solicitação com informações falsas sobre o local do atendimento.", status: "Resolvida", criadoEm: dias(18), providencia: "Conta advertida e solicitação cancelada." }
    ];

    return { usuarios, prestadores, contratantes, servicos, notificacoes, categorias, denuncias };
}
