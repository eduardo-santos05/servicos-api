# Encontre Serviços

Plataforma web que conecta **contratantes** a **prestadores de serviço**, com uma área de **administração**. API REST em Node.js, Express e MongoDB, que também serve o front end (HTML, CSS e JavaScript puro, sem etapa de build) a partir de `src/view/`.

## Funcionalidades

- **Contas:** cadastro com confirmação de e-mail, login com senha ou Google, recuperação de senha, inativação e exclusão da conta. Uma conta pode reunir os perfis de contratante, prestador e administrador.
- **Contratante:** pesquisa prestadores, solicita e acompanha serviços e avalia os concluídos.
- **Prestador:** mantém perfil, certificações, portfólio (com imagens do computador) e disponibilidade; publica serviços e atende solicitações.
- **Administrador:** verifica prestadores e certificações e gerencia usuários, serviços, atendimentos, categorias e denúncias.
- **Apoio:** denúncias, notificações, ajuda em todas as telas (`F1`) e painel de acessibilidade (`Alt + Shift + A`).

## Instalação

Requisitos: Node.js 20.11 ou superior e MongoDB (local ou Atlas).

```bash
npm install
cp .env.example .env   # preencha as variáveis
npm run dev            # ou npm start
```

Acesse `http://localhost:3000`.

Não há rota pública para criar o primeiro administrador: cadastre uma conta, confirme o e-mail e adicione `"admin"` ao campo `perfis` do usuário no MongoDB.

## Configuração

Variáveis do arquivo `.env` (nunca o envie ao repositório):

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `MONGO_URI` | Sim | String de conexão do MongoDB. O banco utilizado é `servicos`. |
| `JWT_SECRET` | Sim | Chave usada para assinar os tokens de login. Use um valor longo e aleatório. |
| `JWT_EXPIRES_IN` | Não | Validade do token de login. Padrão: `1h`. |
| `PORT` | Não | Porta do servidor. Padrão: `3000`. |
| `APP_URL` | Não | Endereço público do site, usado nos links enviados por e-mail (confirmação, recuperação de senha e notificações). Padrão: `http://localhost:3000`. |
| `GOOGLE_CLIENT_ID` | Não | ID do cliente OAuth do Google. Sem ele, o botão de login com Google não aparece. Veja [Login com Google](#login-com-google). |
| `SMTP_HOST` | Não | Servidor SMTP usado para enviar os e-mails. Sem ele, os e-mails são exibidos no console do servidor. |
| `SMTP_PORT` | Não | Porta do SMTP. Padrão: `587`. |
| `SMTP_SECURE` | Não | `true` para TLS direto (porta 465). Padrão: `true` somente na porta 465. |
| `SMTP_USER` / `SMTP_PASS` | Não | Usuário e senha (ou chave de app) do SMTP. |
| `EMAIL_REMETENTE` | Não | Remetente exibido, ex.: `"Encontre Serviços" <nao-responda@seudominio.com>`. |
| `DIAS_PARA_EXCLUSAO` | Não | Dias entre o pedido de exclusão da conta e a exclusão definitiva. Padrão: `30`. |
| `TRUST_PROXY` | Não | Quantidade de proxies reversos à frente do servidor (ex.: `1`). Necessário para o limite de tentativas enxergar o IP de cada pessoa. |

Para gerar o `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Login com Google

1. No [Google Cloud Console](https://console.cloud.google.com/), configure a tela de permissão OAuth (em modo de teste, cadastre os usuários de teste).
2. Crie um **ID do cliente OAuth** do tipo **Aplicativo da Web**.
3. Em **Origens JavaScript autorizadas**, adicione o endereço exato do site, sem barra no final (localmente, `http://localhost:3000` e `http://localhost`).
4. Defina `GOOGLE_CLIENT_ID` no `.env` e reinicie o servidor.

Se o botão não aparecer, confira `GET /config/google`, o `MODO_DEMO` e bloqueadores de anúncios. O erro `origin_mismatch` indica origem diferente da cadastrada.

Uma conta Google com o mesmo e-mail é vinculada à conta existente; se esta nunca foi confirmada, a senha antiga é invalidada. Contas criadas pelo Google definem uma senha em **Esqueci minha senha**.

### Modo demonstração

Com `MODO_DEMO: true` em `src/view/js/config/api.js`, o front end funciona sem API nem banco, com dados no navegador. Entre com `contratante@demo.com`, `prestador@demo.com` ou `admin@demo.com` e qualquer senha.

## Regras de negócio

### Atendimento

| Status atual | Prestador pode | Contratante pode |
| --- | --- | --- |
| `Solicitado` | Aceitar ou recusar (`Cancelado`) | Cancelar |
| `Aceito` | Iniciar (`Em andamento`) ou cancelar | Cancelar |
| `Em andamento` | Concluir | Nenhuma ação |

A avaliação é feita pelo contratante após `Concluído`. Em até 7 dias ele pode editá-la ou apagar o comentário (a nota permanece). O administrador pode ocultar um comentário, informando o motivo, a partir de uma denúncia sobre o serviço. O administrador pode intervir em atendimentos não encerrados, com justificativa de ao menos 10 caracteres.

### Prestadores e serviços

- Prestadores ativos aparecem nas pesquisas como "Verificado" ou "Não verificado". Os rejeitados não recebem solicitações nem publicam serviços.
- O modelo `Servico` guarda o catálogo do prestador (sem `contratanteId`) e as solicitações (com `contratanteId`). Solicitar um serviço publicado cria um novo registro.
- O prestador não remove serviços `Solicitado` ou `Aceito`. Serviços `Concluído` não podem ser removidos por ninguém.

### Identificação dos perfis (PF e PJ)

| Campo | Pessoa física | Pessoa jurídica |
| --- | --- | --- |
| `documento` | CPF | CNPJ |
| `cpfResponsavel` | descartado | obrigatório |
| `razaoSocialOuNomeCompleto` | nome e sobrenome, sem números | razão social |
| `nomeExibicao` | opcional (apelido) | opcional (nome fantasia) |

Um CPF/CNPJ pertence a uma única conta, que pode usá-lo nos dois perfis.

### Contas e segurança

- Links de confirmação de e-mail valem 24 horas; os de redefinição de senha, 30 minutos e um único uso.
- Senhas têm ao menos 8 caracteres, com maiúscula, número e caractere especial, e são guardadas com bcrypt.
- A troca de e-mail pelo próprio usuário exige a senha e a confirmação no novo endereço. A troca de senha encerra as outras sessões.
- Contas inativas ou com exclusão agendada saem das pesquisas. Fazer login reativa a conta e cancela a exclusão, exceto se inativada pelo administrador.
- Login, cadastro e rotas de senha e e-mail têm limite de tentativas (`429`), mantido em memória: com vários servidores, use um limitador compartilhado.

## Estrutura do projeto

```
src/
├── server.js, app.js   Inicialização, rotas e arquivos do front end
├── routes/             Endereços e middlewares
├── controllers/        Requisição e resposta
├── services/           Regras de negócio
├── repositories/       Acesso ao banco
├── models/             Schemas do Mongoose
├── middlewares/        Autenticação, permissões, validações e notificações
├── config/, utils/     Conexão, ambiente e funções de apoio
└── view/               Front end (pages, css, js)
```

O front end (`view/js`) segue as mesmas camadas, além de `components/` e `mocks/`.

## Referência da API

As rotas protegidas exigem o token de login no cabeçalho `Authorization: Bearer <token>`. Os erros são devolvidos em JSON, na chave `erro` (ou `error`, nas validações de documento e de avaliação).

Níveis de acesso utilizados nas tabelas:

- **público:** não exige autenticação.
- **logado:** exige token válido de uma conta ativa.
- **admin:** exige o perfil de administrador.

### Acesso e conta

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `POST /cadastro` | público | Cria uma conta com `{ nome, email, senha }` (senha com no mínimo 8 caracteres, uma letra maiúscula, um número e um caractere especial) e envia o link de confirmação de e-mail. |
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
| `GET /usuarios/meu-perfil` | logado | Dados da própria conta, com `fotoPerfilUrl` (a do perfil de prestador ou, na falta dela, a do contratante). |
| `GET /usuarios/:id` | próprio usuário ou admin | Dados de uma conta. |
| `POST /usuarios/ativos` | admin | Lista as contas ativas. |
| `POST /usuarios/inativos` | admin | Lista as contas desativadas. |
| `POST /usuarios/buscar-por-perfil` | admin | Recebe `{ perfis: "contratante" \| "prestador" \| "admin" }`. |
| `POST /usuarios` | admin | Cria uma conta. |
| `PUT /usuarios/:id` | próprio usuário ou admin | Atualiza `nome` e/ou `email`. Para o próprio usuário, trocar o e-mail exige `senhaAtual` e só vale após confirmar o link enviado ao novo endereço (resposta com `emailPendente`). |
| `PUT /usuarios/:id/senha` | próprio usuário | Recebe `{ senhaAtual, novaSenha }` e devolve `{ mensagem, token }`: as outras sessões são encerradas e o token novo mantém esta. |
| `PUT /usuarios/:id/situacao` | admin | Recebe `{ ativo: true \| false }` para ativar ou desativar uma conta (exceto a própria). |
| `PUT /usuarios/:id/inativar` | próprio usuário | Recebe `{ senha }` e inativa a conta; um novo login a reativa. |
| `POST /usuarios/:id/exclusao` | próprio usuário | Recebe `{ senha }` e agenda a exclusão definitiva da conta. |
| `DELETE /usuarios/:id` | admin | Remove uma conta que não possui perfil de contratante ou prestador. |

### Contratantes

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /contratantes/meu-perfil` | logado | Perfil de contratante do próprio usuário. |
| `GET /contratantes` | admin | Lista os contratantes. |
| `GET /contratantes/:id` | logado | Dados públicos de um contratante: nome de exibição, tipo de pessoa, foto e métricas. Documento, contato e endereços não são expostos. |
| `POST /contratantes/ativos` | admin | Lista os contratantes ativos. |
| `POST /contratantes/filtrar-por-tipo-pessoa` | admin | Recebe `{ tipoPessoa: "PF" \| "PJ" }`. |
| `POST /contratantes` | logado | Cria o perfil de contratante do usuário. Exige `tipoPessoa` e `documento` (CPF na PF, CNPJ na PJ); PJ exige também `cpfResponsavel`; veja [Identificação dos perfis](#identificação-dos-perfis-pf-e-pj). |
| `PUT /contratantes/:id` | dono do perfil | Atualiza o perfil. |
| `DELETE /contratantes/:id` | admin | Remove o perfil. |

### Prestadores

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /prestadores/meu-perfil` | logado | Perfil de prestador do próprio usuário. |
| `GET /prestadores` | público | Lista todos os prestadores ativos. Cada item traz `statusVerificacao` e `verificado` (`true` ou `false`). |
| `GET /prestadores/:id` | público | Detalha um prestador ativo, verificado ou não. |
| `GET /prestadores/:id/avaliacoes` | público | Lista a nota, o comentário, a data e a categoria das avaliações recebidas. |
| `POST /prestadores/ativos` | público | Lista os prestadores ativos, com a indicação de verificação. |
| `POST /prestadores/filtrar-por-tipo-pessoa` | público | Recebe `{ tipoPessoa: "PF" \| "PJ" }`. |
| `POST /prestadores/filtrar-por-id-da-categoria` | público | Recebe `{ id }`. |
| `POST /prestadores/filtrar-por-nome-da-categoria` | público | Recebe `{ nome }`. |
| `POST /prestadores` | logado | Cria o perfil de prestador do usuário, com as mesmas regras de identificação do contratante. |
| `PUT /prestadores/:id` | dono do perfil | Atualiza o perfil, o portfólio (até 10 trabalhos; imagens em data URL JPEG, PNG ou WebP, até 300 mil caracteres cada) e a disponibilidade. |
| `PUT /prestadores/:id/verificacao` | admin | Recebe `{ statusVerificacao: "pendente" \| "em_analise" \| "verificado" \| "rejeitado" }`. |
| `DELETE /prestadores/:id` | admin | Remove o perfil. |
| `GET /prestadores/certificacoes` | admin | Lista as certificações de todos os prestadores, com a situação de cada uma. |
| `PUT /prestadores/:id/certificacoes/:certificacaoId` | admin | Recebe `{ situacao: "aprovada" \| "rejeitada" \| "pendente", motivo, documentoEnviadoEm }` (`motivo` é obrigatório na rejeição). |
| `PUT /prestadores/:id/certificacoes/:certificacaoId/documento` | dono do perfil | Recebe `{ documento }`: data URL de PDF, JPEG, PNG ou WebP, até 500 KB. A certificação volta para análise. |
| `GET /prestadores/:id/certificacoes/:certificacaoId/documento` | dono ou admin | Devolve o comprovante. |

### Serviços

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /servicos` | público | Lista os serviços publicados. |
| `GET /servicos/:id` | público | Detalha um serviço publicado. |
| `POST /servicos/filtrar-por-id-da-categoria` | público | Recebe `{ id }`. |
| `POST /servicos/filtrar-por-nome-da-categoria` | público | Recebe `{ nome }`. |
| `POST /servicos/filtrar-por-tags` | público | Recebe `{ tags: [...] }`. |
| `POST /servicos/filtrar-por-modalidade-de-atendimento` | público | Recebe `{ modalidade: "presencial" \| "remoto" \| "hibrido" }`. |
| `POST /servicos/filtrar-por-status-publicacao` | admin | Recebe `{ statusPublicacao: "rascunho" \| "ativo" \| "pausado" \| "arquivado" }`. |
| `POST /servicos` | contratante ou prestador | O contratante solicita um serviço a um prestador não rejeitado (aceita `localAtendimento` e `periodoDesejado`). O prestador, ao omitir `prestadorId` ou informar o próprio, cadastra um serviço no seu catálogo: sem contratante, sem atendimento e como rascunho. |
| `PUT /servicos/:id` | contratante do serviço ou prestador dono do serviço de catálogo | O contratante altera a própria solicitação enquanto está como `Solicitado`; o prestador altera os serviços do próprio catálogo. |
| `PUT /servicos/:id/status` | participantes do serviço | Recebe `{ statusAtendimento }`. Segue o [fluxo de atendimento](#atendimento). Não se aplica a serviços de catálogo. |
| `PUT /servicos/:id/publicacao` | prestador do serviço | Recebe `{ statusPublicacao: "ativo" \| "pausado" \| "arquivado" }`. |
| `PUT /servicos/:id/feedback` | contratante do serviço | Avalia um serviço concluído com `{ nota, comentario: { texto } }`. |
| `PUT /servicos/:id/feedback/edicao` | contratante do serviço | Altera a avaliação em até 7 dias; `comentario.texto` vazio apaga o comentário. |
| `GET /servicos/:id/feedback` | admin | Consulta a avaliação de um serviço. |
| `PUT /servicos/:id/feedback/moderacao` | admin | Recebe `{ motivo }` (mínimo de 10 caracteres) e oculta o comentário. |
| `DELETE /servicos/:id` | admin ou prestador do serviço | Remove o serviço ou o inativa, caso já possua histórico. O prestador não remove um serviço com atendimento em aberto (`Solicitado` ou `Aceito`): antes é preciso recusar ou cancelar. Serviço `Concluído` não pode ser removido. |
| `GET /meus-servicos/contratante` | logado | Serviços em que o usuário é contratante, em qualquer status de publicação. |
| `GET /meus-servicos/prestador` | logado | Serviços em que o usuário é prestador, em qualquer status de publicação. |
| `GET /meus-servicos/:id` | participantes do serviço | Um serviço do próprio usuário, mesmo que ainda não publicado. |
| `GET /atendimentos` | admin | Lista os atendimentos (solicitações de contratantes). Aceita o filtro `?status=Em%20andamento`. |
| `PUT /atendimentos/:id/status` | admin | Intervenção administrativa: recebe `{ statusAtendimento, justificativa }`. |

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

**Catálogo inicial:** na primeira inicialização, o servidor grava as categorias de `src/config/categoriasPadrao.js`. Isso acontece uma única vez por banco.

**Normalização:** o prestador escolhe categorias do catálogo (não cria novas), e a API grava sempre o `id` e o nome oficiais, ignorando diferenças de maiúsculas, acentos e espaços. Especialidades e tags são gravadas sem espaços sobrando, sem repetições e com a primeira letra maiúscula. Categorias desativadas já vinculadas a um registro continuam aceitas nele.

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

As notificações internas são geradas após operações concluídas com sucesso. O envio de e-mails respeita `avisosEmail`; a criação de avisos de novas solicitações respeita `avisosSolicitacoes`. A preferência de e-mail não desativa as notificações internas.

### Preferências da conta

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /conta/preferencias` | logado | Consulta as preferências da própria conta. |
| `PUT /conta/preferencias` | logado | Atualiza `avisosEmail`, `avisosSolicitacoes` e `sidebarRecolhida` (valores booleanos). |

As preferências ficam vinculadas ao usuário no MongoDB e são sincronizadas entre dispositivos. `avisosEmail` controla o envio de e-mails de notificação; `avisosSolicitacoes` controla os avisos internos sobre novas solicitações; `sidebarRecolhida` define o estado inicial do menu lateral no desktop. Por padrão, os avisos por e-mail começam desativados (adesão explícita), os avisos internos de novas solicitações começam ativados e o menu começa expandido.

## Limitações

- Não há processamento de pagamentos; apenas o valor do serviço é registrado.
- O campo `denunciado` é texto livre, sem vínculo com uma conta.
- Não há testes automatizados.
