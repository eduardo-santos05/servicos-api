# Encontre Serviços

Plataforma web que conecta **contratantes** a **prestadores de serviço verificados**. O contratante pesquisa profissionais, solicita uma contratação, acompanha o atendimento e avalia o resultado; o prestador mantém seu perfil profissional e gerencia as solicitações recebidas; o administrador verifica prestadores e modera a plataforma.

A aplicação é composta por uma API REST em Node.js, Express e MongoDB e por um front end em HTML, CSS e JavaScript puro, servido pela própria API a partir de `src/view/`. Não há etapa de build nem processo separado para o front end.

## Sumário

- [Funcionalidades](#funcionalidades)
- [Perfis de usuário](#perfis-de-usuário)
- [Tecnologias](#tecnologias)
- [Primeiros passos](#primeiros-passos)
- [Configuração](#configuração)
- [Modo demonstração](#modo-demonstração)
- [Arquitetura e estrutura do projeto](#arquitetura-e-estrutura-do-projeto)
- [Referência da API](#referência-da-api)
- [Telas e rotas utilizadas](#telas-e-rotas-utilizadas)
- [Escopo e limitações](#escopo-e-limitações)
- [Licença](#licença)

## Funcionalidades

- **Contas e acesso:** cadastro, login com token JWT, recuperação e redefinição de senha, alteração de senha, edição dos dados da conta e ativação ou desativação de contas pelo administrador.
- **Perfis:** uma mesma conta pode reunir os perfis de contratante, prestador e administrador. Contratantes e prestadores podem ser pessoa física ou jurídica, com CPF ou CNPJ validado.
- **Prestadores:** perfil profissional com categorias, especialidades, certificações, portfólio e disponibilidade. Todos os prestadores ativos aparecem nas pesquisas, com a indicação de verificado ou não verificado; somente os verificados recebem solicitações e publicam serviços.
- **Serviços:** cadastro de serviços pelo prestador no próprio catálogo, solicitação de contratação pelo contratante (com local e período desejado), aceite, conclusão ou cancelamento, publicação e remoção pelo prestador e avaliação pelo contratante, que atualiza a média de notas do prestador.
- **Denúncias:** qualquer usuário logado registra denúncias, acompanha a situação e recebe a providência registrada pelo administrador.
- **Notificações:** avisos automáticos ao receber uma solicitação, quando o status de um serviço muda, ao receber uma avaliação, quando a verificação do perfil é atualizada, quando uma denúncia é registrada (para os administradores) e quando ela é resolvida.
- **Administração:** indicadores gerais e gestão de usuários, prestadores, contratantes, serviços, categorias e denúncias.

## Perfis de usuário

| Perfil | Principais ações |
| --- | --- |
| Contratante | Pesquisar prestadores, solicitar serviços, acompanhar contratações, cancelar solicitações, avaliar serviços concluídos e registrar denúncias. |
| Prestador | Manter perfil, portfólio e disponibilidade; cadastrar, publicar e remover serviços; aceitar, concluir ou cancelar atendimentos; consultar avaliações recebidas; registrar denúncias. |
| Administrador | Verificar prestadores, ativar ou desativar contas, gerenciar categorias e serviços e resolver denúncias. |

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| API | Node.js 20.11 ou superior, Express 5, Mongoose 9 (MongoDB), JSON Web Token, bcryptjs, dotenv |
| Front end | HTML, CSS e JavaScript puro (módulos ES), sem etapa de build |

## Primeiros passos

### Requisitos

- Node.js 20.11 ou superior
- Uma instância do MongoDB acessível (local ou MongoDB Atlas)

### Instalação e execução

```bash
# 1. Instalar as dependências
npm install

# 2. Criar o arquivo de configuração e preencher as variáveis
cp .env.example .env

# 3. Iniciar o servidor
npm run dev    # reinicia automaticamente a cada alteração
npm start      # execução padrão
```

Com o servidor em execução, acesse `http://localhost:3000`.

### Criação do primeiro administrador

A API não expõe uma rota para criar administradores. Para obter o primeiro acesso administrativo, cadastre uma conta pela aplicação e adicione `"admin"` ao campo `perfis` do usuário diretamente no MongoDB.

### Verificação de prestadores

Todos os prestadores ativos aparecem nas pesquisas, identificados como "Verificado" ou "Não verificado". Somente prestadores verificados podem receber solicitações e publicar serviços. O administrador vê todos os perfis em **Prestadores**, filtra pelo status de verificação e atualiza a verificação diretamente na tabela.

## Configuração

A configuração é feita por variáveis de ambiente, lidas do arquivo `.env` na raiz do projeto.

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `MONGO_URI` | Sim | String de conexão do MongoDB. O banco utilizado é `servicos`. |
| `JWT_SECRET` | Sim | Chave usada para assinar os tokens de login. Use um valor longo e aleatório. |
| `JWT_EXPIRES_IN` | Não | Validade do token de login. Padrão: `8h`. |
| `PORT` | Não | Porta do servidor. Padrão: `3000`. |
| `APP_URL` | Não | Endereço público do site, usado no link de redefinição de senha. Padrão: `http://localhost:3000`. |

O servidor não inicia se `MONGO_URI` ou `JWT_SECRET` estiverem ausentes.

## Modo demonstração

Para explorar a interface sem API ou banco de dados, defina `MODO_DEMO: true` em `src/view/js/config/api.js`. O front end passa a usar dados de exemplo armazenados no navegador (`src/view/js/mocks`) e não realiza chamadas à API.

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Contratante | `contratante@demo.com` | qualquer |
| Prestador | `prestador@demo.com` | qualquer |
| Administrador | `admin@demo.com` | qualquer |

O valor padrão é `false`.

## Arquitetura e estrutura do projeto

A API e o front end seguem a mesma organização em camadas, o que mantém as responsabilidades separadas e facilita a manutenção.

| API (`src/`) | Front end (`src/view/js/`) |
| --- | --- |
| `routes` + `controllers` | `controllers` (um por tela) |
| `services` | `services` |
| `repositories` (acesso ao banco) | `repositories` (acesso à API) |
| `middlewares` | `middlewares` (proteção das páginas) |
| `utils`, `config` | `utils`, `config` |

```
src/
├── server.js                   Inicializa o servidor
├── app.js                      Configura o Express, serve o front end e registra as rotas
├── config/                     Conexão com o MongoDB e leitura do .env
├── routes/                     Endereços da API e middlewares de cada rota
├── controllers/                Recebem a requisição, chamam o service e respondem
├── services/                   Regras de negócio
├── repositories/               Única camada que acessa o banco de dados
├── models/                     Schemas do Mongoose
├── middlewares/                Autenticação, permissões, validações, log e notificações
├── utils/                      Formatação de respostas e envio de e-mail
└── view/                       Front end
    ├── index.html              Página inicial
    ├── pages/
    │   ├── publico/            Páginas públicas (pesquisa, perfil, login, cadastro, senha)
    │   ├── contratante/        Área do contratante
    │   ├── prestador/          Área do prestador
    │   ├── admin/              Área administrativa
    │   └── conta/              Configurações e notificações
    ├── css/
    │   ├── base.css            Variáveis (cores, fonte), reset e tipografia
    │   ├── layout.css          Cabeçalho, rodapé, grades, sidebar e barra superior
    │   ├── components.css      Botões, formulários, cards, tabelas, abas, modal e toasts
    │   ├── animations.css      Animações e microinterações
    │   └── pages/              Estilos específicos de cada área
    └── js/
        ├── config/             Endereço da API, modo demonstração e nome da plataforma
        ├── repositories/       Única camada que chama a API (uma função por rota)
        ├── services/           Regras do front end (sessão, filtros, transições de status)
        ├── middlewares/        Proteção das páginas (autenticação e perfil exigido)
        ├── controllers/        Um arquivo por tela, organizado por área
        ├── components/         Cabeçalho, painel, modal, toast, estrelas, tabelas e listas
        ├── utils/              Formatação, DOM e ícones
        └── mocks/              Dados e servidor do modo demonstração
```

## Referência da API

As rotas protegidas exigem o token de login no cabeçalho `Authorization: Bearer <token>`. Os erros são devolvidos em JSON, na chave `erro` (ou `error`, nas validações de documento e de avaliação).

Níveis de acesso utilizados nas tabelas:

- **público:** não exige autenticação.
- **logado:** exige token válido de uma conta ativa.
- **admin:** exige o perfil de administrador.

### Acesso e conta

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `POST /cadastro` | público | Cria uma conta com `{ nome, email, senha }` (senha com no mínimo 8 caracteres). |
| `POST /login` | público | Recebe `{ email, senha }` e devolve `{ usuario, token }`. |
| `POST /recuperar-senha` | público | Recebe `{ email }` e gera um link de redefinição válido por 30 minutos. A resposta é a mesma, exista ou não a conta. |
| `POST /redefinir-senha` | público | Recebe `{ token, senha }` e grava a nova senha. Cada link pode ser usado uma única vez. |

### Usuários

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /usuarios` | admin | Lista os usuários com `nome`, `email`, `perfis`, `ativo`, `fotoPerfilUrl` e `criadoEm`. |
| `GET /usuarios/meu-perfil` | logado | Dados da própria conta. |
| `GET /usuarios/:id` | próprio usuário ou admin | Dados de uma conta. |
| `POST /usuarios/ativos` | admin | Lista as contas ativas. |
| `POST /usuarios/inativos` | admin | Lista as contas desativadas. |
| `POST /usuarios/buscar-por-perfil` | admin | Recebe `{ perfis: "contratante" \| "prestador" \| "admin" }`. |
| `POST /usuarios` | admin | Cria uma conta. |
| `PUT /usuarios/:id` | próprio usuário ou admin | Atualiza `nome` e/ou `email`. |
| `PUT /usuarios/:id/senha` | próprio usuário | Recebe `{ senhaAtual, novaSenha }`. |
| `PUT /usuarios/:id/situacao` | admin | Recebe `{ ativo: true \| false }` para ativar ou desativar uma conta (exceto a própria). |
| `DELETE /usuarios/:id` | admin | Remove uma conta que não possui perfil de contratante ou prestador. |

### Contratantes

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /contratantes/meu-perfil` | logado | Perfil de contratante do próprio usuário. |
| `GET /contratantes` | admin | Lista os contratantes. |
| `GET /contratantes/:id` | logado | Dados públicos de um contratante: nome de exibição, tipo de pessoa, foto e métricas. Documento, contato, endereços e dados de pagamento não são expostos. |
| `POST /contratantes/ativos` | admin | Lista os contratantes ativos. |
| `POST /contratantes/filtrar-por-tipo-pessoa` | admin | Recebe `{ tipoPessoa: "PF" \| "PJ" }`. |
| `POST /contratantes` | logado | Cria o perfil de contratante do usuário (CPF ou CNPJ validado). |
| `PUT /contratantes/:id` | dono do perfil | Atualiza o perfil. |
| `DELETE /contratantes/:id` | admin | Remove o perfil. |

### Prestadores

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /prestadores/meu-perfil` | logado | Perfil de prestador do próprio usuário. |
| `GET /prestadores` | público | Lista todos os prestadores ativos. Cada item traz `statusVerificacao` e `verificado` (`true` ou `false`). |
| `GET /prestadores/:id` | público | Detalha um prestador ativo, verificado ou não. |
| `POST /prestadores/ativos` | público | Lista os prestadores ativos, com a indicação de verificação. |
| `POST /prestadores/filtrar-por-tipo-pessoa` | público | Recebe `{ tipoPessoa: "PF" \| "PJ" }`. |
| `POST /prestadores/filtrar-por-id-da-categoria` | público | Recebe `{ id }`. |
| `POST /prestadores/filtrar-por-nome-da-categoria` | público | Recebe `{ nome }`. |
| `POST /prestadores` | logado | Cria o perfil de prestador do usuário (CPF ou CNPJ validado). |
| `PUT /prestadores/:id` | dono do perfil | Atualiza o perfil, o portfólio e a disponibilidade. |
| `PUT /prestadores/:id/verificacao` | admin | Recebe `{ statusVerificacao: "pendente" \| "em_analise" \| "verificado" \| "rejeitado" }`. |
| `DELETE /prestadores/:id` | admin | Remove o perfil. |

### Serviços

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /servicos` | público | Lista os serviços publicados. |
| `GET /servicos/:id` | público | Detalha um serviço publicado. |
| `POST /servicos/filtrar-por-id-da-categoria` | público | Recebe `{ id }`. |
| `POST /servicos/filtrar-por-nome-da-categoria` | público | Recebe `{ nome }`. |
| `POST /servicos/filtrar-por-tags` | público | Recebe `{ tags: [...] }`. |
| `POST /servicos/filtrar-por-modalidade-de-atendimento` | público | Recebe `{ modalidade: "presencial" \| "remoto" \| "hibrido" }`. |
| `POST /servicos/filtrar-por-status-atendimento` | público | Recebe `{ statusAtendimento }`. |
| `POST /servicos/filtrar-por-status-publicacao` | admin | Recebe `{ statusPublicacao: "rascunho" \| "ativo" \| "pausado" \| "arquivado" }`. |
| `POST /servicos` | contratante ou prestador | O contratante solicita um serviço a um prestador verificado (aceita `localAtendimento` e `periodoDesejado`). O prestador, ao omitir `prestadorId` ou informar o próprio, cadastra um serviço no seu catálogo: sem contratante, sem atendimento e como rascunho. |
| `PUT /servicos/:id` | contratante do serviço ou prestador dono do serviço de catálogo | O contratante altera a própria solicitação enquanto está como `Solicitado`; o prestador altera os serviços do próprio catálogo. |
| `PUT /servicos/:id/status` | participantes do serviço | Recebe `{ statusAtendimento }`. O prestador aceita, conclui ou cancela; o contratante cancela. Não se aplica a serviços de catálogo. |
| `PUT /servicos/:id/publicacao` | prestador do serviço | Recebe `{ statusPublicacao: "ativo" \| "pausado" \| "arquivado" }`. |
| `PUT /servicos/:id/feedback` | contratante do serviço | Avalia um serviço concluído com `{ nota, comentario: { texto } }`. |
| `DELETE /servicos/:id` | admin ou prestador do serviço | Remove o serviço ou o inativa, caso já possua histórico. O prestador não remove um serviço com atendimento em aberto (`Solicitado` ou `Aceito`): antes é preciso recusar, cancelar ou concluir. |
| `GET /meus-servicos/contratante` | logado | Serviços em que o usuário é contratante, em qualquer status de publicação. |
| `GET /meus-servicos/prestador` | logado | Serviços em que o usuário é prestador, em qualquer status de publicação. |
| `GET /meus-servicos/:id` | participantes do serviço | Um serviço do próprio usuário, mesmo que ainda não publicado. |

### Categorias

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /categorias` | público | Lista as categorias ativas. |
| `GET /categorias/todas` | admin | Lista as categorias ativas e inativas. |
| `GET /categorias/:id` | público | Detalha uma categoria. |
| `POST /categorias` | admin | Cria uma categoria com `{ nome, descricao }`. |
| `PUT /categorias/:id` | admin | Atualiza `nome` e/ou `descricao`. |
| `PUT /categorias/:id/situacao` | admin | Recebe `{ ativo: true \| false }`. |
| `DELETE /categorias/:id` | admin | Remove a categoria. |

### Denúncias

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `POST /denuncias` | logado | Registra uma denúncia com `{ denunciado, descricao, servicoId? }` e notifica os administradores. |
| `GET /denuncias/minhas` | logado | Denúncias registradas pelo próprio usuário. |
| `GET /denuncias` | admin | Lista todas as denúncias. |
| `GET /denuncias/:id` | admin | Detalha uma denúncia. |
| `POST /denuncias/filtrar-por-status` | admin | Recebe `{ status: "Aberta" \| "Resolvida" }`. |
| `PUT /denuncias/:id/providencia` | admin | Recebe `{ providencia }` e marca a denúncia como resolvida. |

### Notificações

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /notificacoes` | logado | Notificações do próprio usuário. |
| `PUT /notificacoes/:id/lida` | logado | Marca uma notificação como lida. |
| `PUT /notificacoes/lidas` | logado | Marca todas as notificações como lidas. |
| `DELETE /notificacoes/:id` | logado | Remove uma notificação. |

As notificações são geradas pelo middleware `src/middlewares/gerarNotificacoes.js` após a resposta de sucesso das rotas `POST /servicos`, `PUT /servicos/:id/status`, `PUT /servicos/:id/feedback` e `PUT /prestadores/:id/verificacao`.

## Telas e rotas utilizadas

Os arquivos do front end ficam em `src/view/`.

| Tela | Arquivo | Rotas |
| --- | --- | --- |
| 1. Página inicial | `index.html` | `GET /prestadores` |
| 2. Pesquisa | `pages/publico/pesquisa.html` | `GET /prestadores`, `POST /prestadores/filtrar-por-nome-da-categoria` |
| 3. Perfil público | `pages/publico/prestador.html` | `GET /prestadores/:id`, `GET /servicos` (serviços publicados e comentários) |
| 4. Login | `pages/publico/login.html` | `POST /login` |
| 5. Cadastro | `pages/publico/cadastro.html` | `POST /cadastro`, `POST /login` |
| 6. Dashboard do contratante | `pages/contratante/dashboard.html` | `GET /contratantes/meu-perfil`, `GET /meus-servicos/contratante`, `GET /prestadores` |
| 7. Encontrar profissionais | `pages/contratante/encontrar.html` | Mesmas da tela 2 |
| 8. Solicitar contratação | `pages/contratante/solicitar.html` | `GET /prestadores`, `GET /servicos/:id` (ao partir de um serviço publicado), `POST /servicos` |
| 9. Minhas solicitações | `pages/contratante/solicitacoes.html` | `GET /meus-servicos/contratante`, `PUT /servicos/:id/status` |
| 10. Minhas contratações | `pages/contratante/contratacoes.html` | `GET /meus-servicos/contratante`, `PUT /servicos/:id/status` |
| 11. Detalhes da contratação | `pages/contratante/contratacao.html` | `GET /servicos/:id`, `GET /meus-servicos/:id`, `PUT /servicos/:id/status` |
| 12. Avaliações | `pages/contratante/avaliacoes.html` | `PUT /servicos/:id/feedback` |
| 13. Perfil do contratante | `pages/contratante/perfil.html` | `GET /contratantes/meu-perfil`, `POST /contratantes`, `PUT /contratantes/:id` |
| 14. Dashboard do prestador | `pages/prestador/dashboard.html` | `GET /prestadores/meu-perfil`, `GET /meus-servicos/prestador` |
| 15. Solicitações recebidas | `pages/prestador/solicitacoes.html` | `PUT /servicos/:id/status` |
| 16. Detalhes da solicitação | `pages/prestador/solicitacao.html` | `GET /servicos/:id`, `GET /meus-servicos/:id`, `GET /contratantes/:id`, `PUT /servicos/:id/status` |
| 17. Meus serviços | `pages/prestador/servicos.html` | `GET /meus-servicos/prestador`, `PUT /servicos/:id/publicacao`, `DELETE /servicos/:id` |
| 18. Cadastro e edição de serviço | `pages/prestador/servico-form.html` | `POST /servicos`, `PUT /servicos/:id` |
| 19. Atendimentos | `pages/prestador/atendimentos.html` | `PUT /servicos/:id/status` |
| 20. Histórico | `pages/prestador/historico.html` | `GET /meus-servicos/prestador` |
| 21. Avaliações recebidas | `pages/prestador/avaliacoes.html` | `GET /prestadores/meu-perfil`, `GET /meus-servicos/prestador` |
| 22. Perfil profissional | `pages/prestador/perfil.html` | `GET /prestadores/meu-perfil`, `POST /prestadores`, `PUT /prestadores/:id` |
| 23. Portfólio | `pages/prestador/portfolio.html` | `PUT /prestadores/:id` (`portfolio`) |
| 24. Disponibilidade | `pages/prestador/disponibilidade.html` | `PUT /prestadores/:id` (`disponibilidade`) |
| 25. Dashboard administrativo | `pages/admin/dashboard.html` | `GET /usuarios`, `GET /contratantes`, `GET /prestadores`, `GET /servicos` |
| 26. Usuários | `pages/admin/usuarios.html` | `GET /usuarios` (com e-mail e perfis), `POST /usuarios/ativos`, `POST /usuarios/inativos`, `POST /usuarios/buscar-por-perfil`, `PUT /usuarios/:id/situacao`, `DELETE /usuarios/:id` |
| 27. Prestadores | `pages/admin/prestadores.html` | `GET /prestadores` (todos, com status de verificação), filtros, `PUT /prestadores/:id/verificacao`, `DELETE /prestadores/:id` |
| 28. Contratantes | `pages/admin/contratantes.html` | `GET /contratantes`, `POST /contratantes/filtrar-por-tipo-pessoa`, `DELETE /contratantes/:id` |
| 29. Serviços | `pages/admin/servicos.html` | `POST /servicos/filtrar-por-status-publicacao`, `DELETE /servicos/:id` |
| 30. Categorias | `pages/admin/categorias.html` | `GET /categorias/todas`, `POST /categorias`, `PUT /categorias/:id`, `PUT /categorias/:id/situacao` |
| 31. Denúncias | `pages/admin/denuncias.html` | `GET /denuncias`, `PUT /denuncias/:id/providencia` |
| 32. Configurações | `pages/conta/configuracoes.html` | `PUT /usuarios/:id`, `PUT /usuarios/:id/senha` |
| 33. Recuperar senha | `pages/publico/recuperar-senha.html` | `POST /recuperar-senha` |
| 34. Redefinir senha | `pages/publico/redefinir-senha.html` | `POST /redefinir-senha` |
| 35. Notificações | `pages/conta/notificacoes.html` | `GET /notificacoes`, `PUT /notificacoes/:id/lida`, `PUT /notificacoes/lidas` |
| 36. Minhas denúncias | `pages/conta/denuncias.html` | `POST /denuncias`, `GET /denuncias/minhas`, `GET /meus-servicos/contratante`, `GET /meus-servicos/prestador` |

## Escopo e limitações

Pontos a considerar ao implantar ou evoluir a plataforma:

- **Envio de e-mail:** não há um provedor de e-mail integrado. O link de redefinição de senha é registrado no console do servidor. Para habilitar o envio real, implemente a chamada ao provedor escolhido em `src/utils/enviarEmail.js`.
- **Serviços de catálogo e atendimentos:** o mesmo modelo `Servico` guarda os serviços cadastrados pelo prestador (sem `contratanteId`) e as solicitações de contratantes (com `contratanteId`). Ao solicitar a partir de um serviço publicado, o front end cria uma nova solicitação com os mesmos dados; o serviço do catálogo permanece inalterado.
- **Remoção de serviços pelo prestador:** serviços com atendimento em aberto (`Solicitado` ou `Aceito`) não podem ser removidos pelo prestador; o administrador não tem essa restrição.
- **Prestadores não verificados:** aparecem nas listagens e têm perfil público, mas não recebem solicitações nem publicam serviços.
- **Denúncias:** o campo `denunciado` é um texto livre (nome do prestador, do contratante ou do serviço); a denúncia não fica vinculada a uma conta específica.
