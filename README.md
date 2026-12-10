# Encontre Serviços

Plataforma web que conecta **contratantes** a **prestadores de serviço**. O contratante pesquisa profissionais, solicita uma contratação, acompanha o atendimento e avalia o resultado; o prestador mantém seu perfil profissional e gerencia as solicitações recebidas; o administrador verifica prestadores e modera a plataforma.

A aplicação é composta por uma **API REST** em Node.js, Express e MongoDB e por um **front end** em HTML, CSS e JavaScript puro, servido pela própria API a partir de `src/view/`. Não há etapa de build nem processo separado para o front end: um único `npm start` sobe tudo.

## Sumário

- [Funcionalidades](#funcionalidades)
- [Perfis de usuário](#perfis-de-usuário)
- [Tecnologias](#tecnologias)
- [Primeiros passos](#primeiros-passos)
- [Configuração](#configuração)
- [Login com Google](#login-com-google)
- [E-mails e segurança da conta](#e-mails-e-segurança-da-conta)
- [Modo demonstração](#modo-demonstração)
- [Arquitetura e estrutura do projeto](#arquitetura-e-estrutura-do-projeto)
- [Referência da API](#referência-da-api)
- [Telas e rotas utilizadas](#telas-e-rotas-utilizadas)
- [Regras de negócio e limitações](#regras-de-negócio-e-limitações)

## Funcionalidades

- **Contas e acesso:** cadastro com confirmação de e-mail, login com e-mail e senha ou com a conta Google, autenticação por token JWT, recuperação e redefinição de senha, alteração de senha, edição dos dados da conta, inativação e exclusão da própria conta.
- **Perfis:** uma mesma conta pode reunir os perfis de contratante, prestador e administrador. Contratantes e prestadores podem ser pessoa física ou jurídica, com CPF ou CNPJ validado.
- **Prestadores:** perfil profissional com foto, categorias, especialidades, certificações, portfólio e disponibilidade. Todos os prestadores ativos aparecem nas pesquisas, com a indicação de verificado ou não verificado; somente os verificados recebem solicitações e publicam serviços.
- **Serviços:** cadastro de serviços pelo prestador no próprio catálogo, solicitação de contratação pelo contratante (com local e período desejado), aceite, conclusão ou cancelamento, publicação e remoção pelo prestador e avaliação pelo contratante, que atualiza a média de notas do prestador.
- **Denúncias:** qualquer usuário logado registra denúncias, acompanha a situação e recebe a providência registrada pelo administrador.
- **Notificações:** avisos automáticos ao receber uma solicitação, quando o status de um serviço muda, ao receber uma avaliação, quando a verificação do perfil é atualizada, quando uma denúncia é registrada (para os administradores) e quando ela é resolvida.
- **Ajuda:** botão de ajuda em todas as telas com orientações específicas da tela atual e atalhos de teclado (`F1` ou `Shift + ?`; `Esc` fecha), além da Central de ajuda com perguntas frequentes, busca e filtro por tema.
- **Acessibilidade:** link "Pular para o conteúdo", painel de acessibilidade (`Alt + Shift + A`) com tamanho do texto, alto contraste, destaque de links, espaçamento de texto, fonte para leitura, redução de animações, foco reforçado e escala de cinza; modais com foco preso e devolvido e avisos para leitores de tela. As preferências ficam salvas no navegador.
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
| API | Node.js 20.11 ou superior, Express 5, Mongoose 9 (MongoDB), JSON Web Token, bcryptjs, Nodemailer, dotenv |
| Front end | HTML, CSS e JavaScript puro (módulos ES), sem etapa de build |
| Integrações | Google Identity Services (login com Google) e SMTP (envio de e-mails), ambas opcionais |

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

A API não expõe uma rota pública para criar administradores. Para obter o primeiro acesso administrativo, cadastre uma conta pela aplicação, confirme o e-mail e adicione `"admin"` ao campo `perfis` do usuário diretamente no MongoDB. Depois disso, administradores podem criar outras contas em `POST /usuarios`.

### Verificação de prestadores

Todos os prestadores ativos aparecem nas pesquisas, identificados como "Verificado" ou "Não verificado". Somente prestadores verificados podem receber solicitações e publicar serviços. O administrador vê todos os perfis em **Prestadores**, filtra pelo status de verificação e atualiza a verificação diretamente na tabela.

## Configuração

A configuração é feita por variáveis de ambiente, lidas do arquivo `.env` na raiz do projeto (modelo em `.env.example`). O arquivo `.env` já está no `.gitignore`: nunca o envie ao repositório.

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `MONGO_URI` | Sim | String de conexão do MongoDB. O banco utilizado é `servicos`. |
| `JWT_SECRET` | Sim | Chave usada para assinar os tokens de login. Use um valor longo e aleatório. |
| `JWT_EXPIRES_IN` | Não | Validade do token de login. Padrão: `8h`. |
| `PORT` | Não | Porta do servidor. Padrão: `3000`. |
| `APP_URL` | Não | Endereço público do site, usado nos links enviados por e-mail (confirmação de cadastro e redefinição de senha). Padrão: `http://localhost:3000`. |
| `GOOGLE_CLIENT_ID` | Não | ID do cliente OAuth do Google. Sem ele, o botão de login com Google não aparece. Veja [Login com Google](#login-com-google). |
| `SMTP_HOST` | Não | Servidor SMTP usado para enviar os e-mails. Sem ele, os e-mails são exibidos no console do servidor. |
| `SMTP_PORT` | Não | Porta do SMTP. Padrão: `587`. |
| `SMTP_SECURE` | Não | `true` para TLS direto (porta 465). Padrão: `true` somente na porta 465. |
| `SMTP_USER` / `SMTP_PASS` | Não | Usuário e senha (ou chave de app) do SMTP. |
| `EMAIL_REMETENTE` | Não | Remetente exibido, ex.: `"Encontre Serviços" <nao-responda@seudominio.com>`. |
| `DIAS_PARA_EXCLUSAO` | Não | Dias entre o pedido de exclusão da conta e a exclusão definitiva. Padrão: `30`. |

Exemplo mínimo de `.env` para desenvolvimento:

```env
MONGO_URI = mongodb+srv://usuario:senha@cluster.xxxxx.mongodb.net/
JWT_SECRET = gere_uma_chave_secreta_de_64_caracteres_hex
APP_URL = http://localhost:3000
```

Para gerar uma chave segura para o `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

O servidor não inicia se `MONGO_URI` ou `JWT_SECRET` estiverem ausentes.

## Login com Google

As telas de login e de cadastro exibem o botão do Google (Google Identity Services) quando o servidor tem um `GOOGLE_CLIENT_ID` configurado. Não é necessária chave secreta.

### Como ativar

1. No [Google Cloud Console](https://console.cloud.google.com/), crie ou escolha um projeto.
2. Em **APIs e serviços → Tela de permissão OAuth**, escolha o tipo **Externo** e preencha o nome do aplicativo e o e-mail de suporte. Enquanto o app estiver em modo de teste, adicione os e-mails que vão testar em **Usuários de teste**.
3. Em **APIs e serviços → Credenciais**, crie um **ID do cliente OAuth** do tipo **Aplicativo da Web**.
4. Em **Origens JavaScript autorizadas**, adicione o endereço exato do site, sem barra no final: `http://localhost:3000` (e `http://localhost`, recomendado para testes locais) e o domínio de produção, com `https://`.
5. Copie o ID do cliente para o `.env`:

   ```env
   GOOGLE_CLIENT_ID = 123456789-xxxxxxxx.apps.googleusercontent.com
   ```

6. Reinicie o servidor. O `.env` só é lido na inicialização.

Para conferir se deu certo, abra `http://localhost:3000/config/google`: a resposta deve trazer o `clienteId` em vez de `null`.

### Como funciona

1. O front end consulta `GET /config/google`. Se vier um ID, carrega o script do Google e exibe o botão.
2. Ao clicar, o Google devolve um token (`credencial`), que o front end envia para `POST /login/google`.
3. A API confere o token com o Google, verificando se foi emitido para o seu `GOOGLE_CLIENT_ID`, se o emissor é o Google, se não expirou e se o e-mail da conta Google é verificado.
4. Se não existir conta com esse e-mail, uma conta nova é criada, já com o e-mail confirmado. Se já existir, ela é vinculada à conta Google e passa a aceitar os dois tipos de login. Em ambos os casos a API devolve `{ usuario, token, aviso, novo }`, no mesmo formato de `POST /login`.
5. No cadastro, a pessoa escolhe o perfil e aceita os termos de uso antes de usar o botão do Google. Contas novas seguem para completar o perfil; contas existentes vão direto ao painel.

Contas criadas pelo Google recebem uma senha aleatória. Para também entrar com e-mail e senha, a pessoa usa **Esqueci minha senha** e define uma.

### Solução de problemas

| Sintoma | Causa provável |
| --- | --- |
| O botão não aparece | `GOOGLE_CLIENT_ID` ausente, servidor não reiniciado após editar o `.env`, `MODO_DEMO` ativado ou script do Google bloqueado (conexão ou bloqueador de anúncios). |
| Erro `origin_mismatch` no popup | A origem não foi cadastrada no passo 4 ou difere da URL aberta no navegador (porta, `http`/`https`, `localhost` x `127.0.0.1`). |
| Google bloqueia o acesso | O app está em modo de teste e o e-mail não consta em **Usuários de teste**. |
| `401 google_invalido` | O token foi emitido para outro ID de cliente, expirou ou o e-mail não é verificado. |
| `409 google_conflito` | O e-mail já está vinculado a outra conta Google. |

## E-mails e segurança da conta

- **Confirmação de e-mail:** após o cadastro por e-mail e senha (`POST /cadastro`), a API envia um link válido por 24 horas. O login responde `403` com `codigo: "email_nao_confirmado"` até a confirmação (`POST /confirmar-email` com `{ token }`). Um novo link pode ser pedido em `POST /reenviar-confirmacao` com `{ email }`. Contas criadas pelo Google já nascem confirmadas.
- **Recuperação de senha:** `POST /recuperar-senha` envia um link válido por 30 minutos e de uso único. A resposta é a mesma, exista ou não a conta.
- **Envio de e-mails:** o envio é feito por SMTP (Nodemailer). Sem `SMTP_HOST`, a mensagem é escrita no console do servidor, o que permite desenvolver sem um provedor de e-mail.
- **Inativar a própria conta:** `PUT /usuarios/:id/inativar` com `{ senha }`. O perfil some da plataforma; fazer login reativa a conta. Contas inativadas por um administrador continuam bloqueadas.
- **Exclusão definitiva:** `POST /usuarios/:id/exclusao` com `{ senha }`. A conta fica inativa e é apagada depois de `DIAS_PARA_EXCLUSAO` dias (usuário, perfis de prestador e contratante, notificações e tokens; os serviços ligados a ela são desativados). Fazer login antes do prazo cancela a exclusão. O servidor verifica as exclusões vencidas ao iniciar e a cada hora.
- **Foto de perfil:** escolhida do dispositivo (galeria ou câmera), com giro, zoom e enquadramento no navegador; é salva como imagem JPEG 512×512 em `fotoPerfilUrl`. Remover a foto pede confirmação antes de apagar.
- **Senhas:** guardadas com hash (bcrypt), com no mínimo 8 caracteres. Os campos de senha têm o ícone de olho para mostrar e ocultar o texto digitado.
- **Telefone e CPF/CNPJ:** os campos aceitam somente números, até o limite de dígitos (telefone: 10 ou 11; documento: 11 para CPF ou 14 para CNPJ), e mostram o valor formatado ao sair do campo. A API também valida e grava somente os dígitos.

## Modo demonstração

Para explorar a interface sem API ou banco de dados, defina `MODO_DEMO: true` em `src/view/js/config/api.js`. O front end passa a usar dados de exemplo armazenados no navegador (`src/view/js/mocks`) e não realiza chamadas à API. Nesse modo o botão do Google fica desativado.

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
├── server.js                   Inicializa o servidor e agenda as exclusões de contas vencidas
├── app.js                      Configura o Express, serve o front end e registra as rotas
├── config/                     Conexão com o MongoDB e leitura do .env
├── routes/                     Endereços da API e middlewares de cada rota
├── controllers/                Recebem a requisição, chamam o service e respondem
├── services/                   Regras de negócio
├── repositories/               Única camada que acessa o banco de dados
├── models/                     Schemas do Mongoose
├── middlewares/                Autenticação, permissões, validações, log e notificações
├── utils/                      Formatação de respostas, validações e envio de e-mail
└── view/                       Front end
    ├── index.html              Página inicial
    ├── pages/
    │   ├── publico/            Pesquisa, perfil público, login, cadastro, senha, confirmação de e-mail e ajuda
    │   ├── contratante/        Área do contratante
    │   ├── prestador/          Área do prestador
    │   ├── admin/              Área administrativa
    │   └── conta/              Configurações, notificações e denúncias do usuário
    ├── css/
    │   ├── base.css            Variáveis (cores, fonte), reset e tipografia
    │   ├── layout.css          Cabeçalho, rodapé, grades, sidebar e barra superior
    │   ├── components.css      Botões, formulários, cards, tabelas, abas, modal e toasts
    │   ├── animations.css      Animações e microinterações
    │   └── pages/              Estilos específicos de cada área
    └── js/
        ├── config/             Endereço da API, modo demonstração e nome da plataforma
        ├── repositories/       Única camada que chama a API (uma função por rota)
        ├── services/           Regras do front end (sessão, filtros, transições de status,
        │                       conteúdo de ajuda e preferências de acessibilidade)
        ├── middlewares/        Proteção das páginas (autenticação e perfil exigido)
        ├── controllers/        Um arquivo por tela, organizado por área
        ├── components/         Cabeçalho, painel, modal, toast, estrelas, tabelas, listas,
        │                       botão do Google, editor de foto, ajuda e acessibilidade
        ├── utils/              Formatação, máscaras, DOM e ícones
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
| `POST /cadastro` | público | Cria uma conta com `{ nome, email, senha }` (senha com no mínimo 8 caracteres) e envia o link de confirmação de e-mail. |
| `POST /login` | público | Recebe `{ email, senha }` e devolve `{ usuario, token, aviso }`. Responde `403` com `email_nao_confirmado` se o e-mail ainda não foi confirmado. |
| `GET /config/google` | público | Devolve `{ clienteId }`, o ID público do cliente OAuth (`null` se o login com Google não estiver configurado). |
| `POST /login/google` | público | Recebe `{ credencial }` (token do botão do Google) e devolve `{ usuario, token, aviso, novo }`. Cria a conta na primeira vez ou vincula a uma conta existente com o mesmo e-mail. |
| `POST /confirmar-email` | público | Recebe `{ token }` e confirma o e-mail da conta. |
| `POST /reenviar-confirmacao` | público | Recebe `{ email }` e envia um novo link de confirmação. |
| `POST /recuperar-senha` | público | Recebe `{ email }` e gera um link de redefinição válido por 30 minutos. A resposta é a mesma, exista ou não a conta. |
| `POST /redefinir-senha` | público | Recebe `{ token, senha }` e grava a nova senha. Cada link pode ser usado uma única vez. |

### Usuários

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /usuarios` | admin | Lista os usuários com `nome`, `email`, `perfis`, `ativo` e `criadoEm`. |
| `GET /usuarios/meu-perfil` | logado | Dados da própria conta. |
| `GET /usuarios/:id` | próprio usuário ou admin | Dados de uma conta. |
| `POST /usuarios/ativos` | admin | Lista as contas ativas. |
| `POST /usuarios/inativos` | admin | Lista as contas desativadas. |
| `POST /usuarios/buscar-por-perfil` | admin | Recebe `{ perfis: "contratante" \| "prestador" \| "admin" }`. |
| `POST /usuarios` | admin | Cria uma conta. |
| `PUT /usuarios/:id` | próprio usuário ou admin | Atualiza `nome` e/ou `email`. |
| `PUT /usuarios/:id/senha` | próprio usuário | Recebe `{ senhaAtual, novaSenha }`. |
| `PUT /usuarios/:id/situacao` | admin | Recebe `{ ativo: true \| false }` para ativar ou desativar uma conta (exceto a própria). |
| `PUT /usuarios/:id/inativar` | próprio usuário | Recebe `{ senha }` e inativa a conta; um novo login a reativa. |
| `POST /usuarios/:id/exclusao` | próprio usuário | Recebe `{ senha }` e agenda a exclusão definitiva da conta. |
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
| Página inicial | `index.html` | `GET /prestadores` |
| Pesquisa | `pages/publico/pesquisa.html` | `GET /prestadores`, `POST /prestadores/filtrar-por-nome-da-categoria` |
| Perfil público | `pages/publico/prestador.html` | `GET /prestadores/:id`, `GET /servicos` (serviços publicados e comentários) |
| Login | `pages/publico/login.html` | `POST /login`, `GET /config/google`, `POST /login/google` |
| Cadastro | `pages/publico/cadastro.html` | `POST /cadastro`, `GET /config/google`, `POST /login/google` |
| Confirmar e-mail | `pages/publico/confirmar-email.html` | `POST /confirmar-email`, `POST /reenviar-confirmacao` |
| Recuperar senha | `pages/publico/recuperar-senha.html` | `POST /recuperar-senha` |
| Redefinir senha | `pages/publico/redefinir-senha.html` | `POST /redefinir-senha` |
| Central de ajuda | `pages/publico/ajuda.html` | Nenhuma (conteúdo do front end) |
| Dashboard do contratante | `pages/contratante/dashboard.html` | `GET /contratantes/meu-perfil`, `GET /meus-servicos/contratante`, `GET /prestadores` |
| Encontrar profissionais | `pages/contratante/encontrar.html` | Mesmas da pesquisa |
| Solicitar contratação | `pages/contratante/solicitar.html` | `GET /prestadores`, `GET /servicos/:id` (ao partir de um serviço publicado), `POST /servicos` |
| Minhas solicitações | `pages/contratante/solicitacoes.html` | `GET /meus-servicos/contratante`, `PUT /servicos/:id/status` |
| Minhas contratações | `pages/contratante/contratacoes.html` | `GET /meus-servicos/contratante`, `PUT /servicos/:id/status` |
| Detalhes da contratação | `pages/contratante/contratacao.html` | `GET /servicos/:id`, `GET /meus-servicos/:id`, `PUT /servicos/:id/status` |
| Avaliações (contratante) | `pages/contratante/avaliacoes.html` | `PUT /servicos/:id/feedback` |
| Perfil do contratante | `pages/contratante/perfil.html` | `GET /contratantes/meu-perfil`, `POST /contratantes`, `PUT /contratantes/:id` |
| Dashboard do prestador | `pages/prestador/dashboard.html` | `GET /prestadores/meu-perfil`, `GET /meus-servicos/prestador` |
| Solicitações recebidas | `pages/prestador/solicitacoes.html` | `PUT /servicos/:id/status` |
| Detalhes da solicitação | `pages/prestador/solicitacao.html` | `GET /servicos/:id`, `GET /meus-servicos/:id`, `GET /contratantes/:id`, `PUT /servicos/:id/status` |
| Meus serviços | `pages/prestador/servicos.html` | `GET /meus-servicos/prestador`, `PUT /servicos/:id/publicacao`, `DELETE /servicos/:id` |
| Cadastro e edição de serviço | `pages/prestador/servico-form.html` | `POST /servicos`, `PUT /servicos/:id` |
| Atendimentos | `pages/prestador/atendimentos.html` | `PUT /servicos/:id/status` |
| Histórico | `pages/prestador/historico.html` | `GET /meus-servicos/prestador` |
| Avaliações recebidas | `pages/prestador/avaliacoes.html` | `GET /prestadores/meu-perfil`, `GET /meus-servicos/prestador` |
| Perfil profissional | `pages/prestador/perfil.html` | `GET /prestadores/meu-perfil`, `POST /prestadores`, `PUT /prestadores/:id` |
| Portfólio | `pages/prestador/portfolio.html` | `PUT /prestadores/:id` (`portfolio`) |
| Disponibilidade | `pages/prestador/disponibilidade.html` | `PUT /prestadores/:id` (`disponibilidade`) |
| Dashboard administrativo | `pages/admin/dashboard.html` | `GET /usuarios`, `GET /contratantes`, `GET /prestadores`, `GET /servicos` |
| Usuários | `pages/admin/usuarios.html` | `GET /usuarios`, `POST /usuarios/ativos`, `POST /usuarios/inativos`, `POST /usuarios/buscar-por-perfil`, `PUT /usuarios/:id/situacao`, `DELETE /usuarios/:id` |
| Prestadores | `pages/admin/prestadores.html` | `GET /prestadores`, filtros, `PUT /prestadores/:id/verificacao`, `DELETE /prestadores/:id` |
| Contratantes | `pages/admin/contratantes.html` | `GET /contratantes`, `POST /contratantes/filtrar-por-tipo-pessoa`, `DELETE /contratantes/:id` |
| Serviços | `pages/admin/servicos.html` | `POST /servicos/filtrar-por-status-publicacao`, `DELETE /servicos/:id` |
| Categorias | `pages/admin/categorias.html` | `GET /categorias/todas`, `POST /categorias`, `PUT /categorias/:id`, `PUT /categorias/:id/situacao` |
| Denúncias (admin) | `pages/admin/denuncias.html` | `GET /denuncias`, `PUT /denuncias/:id/providencia` |
| Configurações | `pages/conta/configuracoes.html` | `PUT /usuarios/:id`, `PUT /usuarios/:id/senha`, `PUT /usuarios/:id/inativar`, `POST /usuarios/:id/exclusao` |
| Notificações | `pages/conta/notificacoes.html` | `GET /notificacoes`, `PUT /notificacoes/:id/lida`, `PUT /notificacoes/lidas` |
| Minhas denúncias | `pages/conta/denuncias.html` | `POST /denuncias`, `GET /denuncias/minhas`, `GET /meus-servicos/contratante`, `GET /meus-servicos/prestador` |

## Regras de negócio e limitações

Pontos a considerar ao implantar ou evoluir a plataforma:

- **Serviços de catálogo e atendimentos:** o mesmo modelo `Servico` guarda os serviços cadastrados pelo prestador (sem `contratanteId`) e as solicitações de contratantes (com `contratanteId`). Ao solicitar a partir de um serviço publicado, o front end cria uma nova solicitação com os mesmos dados; o serviço do catálogo permanece inalterado.
- **Remoção de serviços pelo prestador:** serviços com atendimento em aberto (`Solicitado` ou `Aceito`) não podem ser removidos pelo prestador; o administrador não tem essa restrição.
- **Prestadores não verificados:** aparecem nas listagens e têm perfil público, mas não recebem solicitações nem publicam serviços.
- **Denúncias:** o campo `denunciado` é um texto livre (nome do prestador, do contratante ou do serviço); a denúncia não fica vinculada a uma conta específica.
- **Administradores:** não existe rota pública para criar o primeiro administrador; ele é definido diretamente no banco.
- **Sem testes automatizados:** o script `npm test` ainda não executa nenhuma suíte.