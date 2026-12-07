# Serviços API

API REST para gerenciamento de usuários, contratantes, prestadores e serviços.

## Requisitos

- Node.js 20.11 ou superior
- MongoDB Atlas ou MongoDB configurado como replica set (necessário para transações de feedback)

## Configuração

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env` e preencha `MONGO_URI` e `JWT_SECRET`.
3. Use uma chave JWT aleatória e forte. Não compartilhe nem versione o arquivo `.env`.
4. Inicie a API:

   ```bash
   npm start
   ```

A API inicia na porta `3000`.

## Fluxo básico

1. `POST /cadastro` cria uma conta comum. O cadastro público não permite escolher perfis.
2. `POST /login` autentica e retorna o token JWT.
3. Com `Authorization: Bearer <token>`, o usuário pode criar seu próprio perfil em `POST /contratantes` ou `POST /prestadores`.
4. A criação do perfil associa o documento ao usuário autenticado e sincroniza o perfil na conta.
5. Um contratante cria uma solicitação em `POST /servicos`. O `contratanteId` é obtido pelo token; não deve ser enviado pelo cliente.
6. O prestador responsável atualiza o atendimento em `PUT /servicos/:id/status`.
7. O prestador responsável publica ou pausa o anúncio em `PUT /servicos/:id/publicacao`. A publicação exige que o prestador esteja ativo e com `statusVerificacao: "verificado"`.
8. Após a conclusão, o contratante dono pode enviar um feedback em `PUT /servicos/:id/feedback`.

## Regras de acesso

- As consultas públicas de serviços retornam somente anúncios ativos e publicados.
- As consultas públicas de prestadores retornam somente prestadores ativos e verificados.
- Listagens administrativas de usuários e contratantes exigem perfil `admin`.
- A atualização de perfil é limitada ao proprietário autenticado; remoção de perfis é administrativa.
- O perfil `admin` deve ser atribuído por procedimento administrativo confiável diretamente no banco ou por ferramenta administrativa protegida. Nunca o inclua no cadastro público.
- O middleware de autenticação consulta o estado atual da conta e os perfis no banco, portanto desativação e revogação de privilégios passam a valer mesmo para tokens ainda não expirados.

## Observações importantes

- O fluxo de feedback utiliza transação MongoDB. Em ambiente local, configure um replica set; uma instância standalone não oferece suporte a transações.
- A verificação de prestadores está representada por `statusVerificacao`. A alteração para `verificado` é uma ação administrativa e não está exposta a usuários comuns.
- Antes de produção, configure HTTPS, CORS conforme os domínios autorizados, limitação de tentativas de login/cadastro, logs sem dados sensíveis e backups do banco.
