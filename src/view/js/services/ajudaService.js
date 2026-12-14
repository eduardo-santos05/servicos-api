// Regras do sistema de ajuda: conteúdo contextual de cada tela, perguntas frequentes e busca
import { CONFIG } from "../config/api.js";

// Chave da tela atual a partir do endereço: "area/arquivo" (ex.: prestador/servicos). A página inicial é "publico/home".
export function chaveDaTela(caminho = location.pathname) {
    const partes = caminho.match(/pages\/([^/]+)\/([^/.]+)\.html/);
    return partes ? `${partes[1]}/${partes[2]}` : "publico/home";
}

export const ATALHOS = [
    ["F1", "Abrir a ajuda desta tela"],
    ["Alt + Shift + A", "Abrir as opções de acessibilidade"],
    ["Alt + Shift + +", "Aumentar o tamanho do texto"],
    ["Alt + Shift + -", "Diminuir o tamanho do texto"],
    ["Tab / Shift + Tab", "Avançar ou voltar entre links, botões e campos"],
    ["Esc", "Fechar a ajuda e outras janelas abertas"]
];

const TELAS = {
    "publico/home": { titulo: "Página inicial", resumo: "Pesquise um serviço ou navegue pelas categorias para encontrar profissionais.", passos: ["Digite o serviço ou o nome do profissional na busca e pressione Enter.", "Use as categorias para ver profissionais de uma área.", "Crie uma conta para solicitar contratações."] },
    "publico/pesquisa": { titulo: "Pesquisa de profissionais", resumo: "Encontre e compare profissionais.", passos: ["Busque por nome, categoria ou especialidade.", "Refine os resultados pelos filtros laterais.", "Abra um card para ver avaliações, portfólio e serviços."], dica: "Somente prestadores com o selo Verificado recebem solicitações." },
    "publico/prestador": { titulo: "Perfil do profissional", resumo: "Veja os dados, avaliações, portfólio e serviços publicados.", passos: ["Confira a média de notas e os comentários.", "Escolha um serviço publicado ou clique em solicitar contratação."] },
    "publico/login": { titulo: "Entrar", resumo: "Acesse o seu painel com e-mail e senha.", passos: ["Informe o e-mail e a senha cadastrados.", "Use o ícone de olho para conferir a senha digitada.", "Esqueceu a senha? Use o link de recuperação.", "Tem conta Google? Clique em Fazer login com o Google para entrar sem senha."] },
    "publico/cadastro": { titulo: "Cadastro", resumo: "Crie uma conta para contratar ou oferecer serviços.", passos: ["Informe nome, e-mail e senha e escolha o perfil: contratante, prestador ou ambos.", "Confirme o e-mail pelo link recebido.", "No primeiro acesso, complete o perfil: nele você escolhe se é pessoa física ou jurídica e informa o CPF ou CNPJ.", "Ou escolha o perfil e use Inscrever-se com o Google: não precisa de senha nem de confirmar o e-mail."] },
    "publico/recuperar-senha": { titulo: "Recuperar senha", resumo: "Receba um link para criar uma nova senha.", passos: ["Informe o e-mail da conta.", "Abra o link recebido e defina a nova senha."] },
    "publico/redefinir-senha": { titulo: "Redefinir senha", resumo: "Crie uma nova senha para a sua conta.", passos: ["Digite a nova senha atendendo aos requisitos exibidos.", "Repita a senha para confirmar."] },
    "publico/confirmar-email": { titulo: "Confirmação de e-mail", resumo: "Confirme o seu e-mail para liberar o acesso.", passos: ["Se o link expirou, peça um novo e-mail de confirmação."] },
    "publico/ajuda": { titulo: "Central de ajuda", resumo: "Perguntas frequentes e orientações de uso da plataforma.", passos: ["Digite uma palavra na busca para filtrar as perguntas.", "Clique em uma pergunta para ver a resposta."] },

    "contratante/dashboard": { titulo: "Início do contratante", resumo: "Resumo das suas solicitações e contratações.", passos: ["Acompanhe os números do topo.", "Use os atalhos para encontrar profissionais ou ver solicitações."] },
    "contratante/encontrar": { titulo: "Encontrar profissionais", resumo: "Pesquise prestadores sem sair do painel.", passos: ["Busque e filtre os profissionais.", "Abra o perfil e solicite a contratação."] },
    "contratante/solicitar": { titulo: "Solicitar contratação", resumo: "Envie um pedido ao prestador escolhido.", passos: ["Descreva o serviço e o período desejado.", "Para o local, escolha um endereço cadastrado no seu perfil ou digite outro.", "Envie a solicitação e aguarde o aceite do prestador."] },
    "contratante/solicitacoes": { titulo: "Minhas solicitações", resumo: "Todos os pedidos que você enviou, em qualquer status.", passos: ["Use as abas para ver os pedidos por status.", "Cancele uma solicitação que não é mais necessária, enquanto ela estiver pendente ou aceita."] },
    "contratante/contratacoes": { titulo: "Minhas contratações", resumo: "Serviços aceitos, em andamento e concluídos.", passos: ["Abra uma contratação para ver os detalhes.", "Avalie o serviço depois de concluído."] },
    "contratante/contratacao": { titulo: "Detalhes da contratação", resumo: "Todas as informações de um serviço contratado.", passos: ["Confira o status e o histórico.", "Cancele enquanto o pedido estiver pendente ou aceito e avalie depois de concluído."] },
    "contratante/avaliacoes": { titulo: "Avaliações", resumo: "Avalie os serviços concluídos.", passos: ["Escolha de 1 a 5 estrelas.", "Escreva um comentário que ajude outros contratantes.", "Você pode editar a avaliação ou apagar o comentário em até 7 dias."] },
    "contratante/perfil": { titulo: "Meu perfil", resumo: "Dados do seu perfil de contratante.", passos: ["Escolha primeiro o tipo de perfil: pessoa física pede CPF e nome completo; pessoa jurídica pede CNPJ, razão social e o CPF do responsável legal.", "O nome de exibição é opcional: em branco, usamos o nome completo ou a razão social.", "Se você já tem perfil de prestador, os dados em comum vêm preenchidos: confira e salve.", "O e-mail de faturamento é opcional e pode ser diferente do e-mail de acesso.", "Em Endereços de atendimento, cadastre os locais onde costuma precisar de serviços: você poderá escolhê-los ao solicitar uma contratação."] },

    "prestador/dashboard": { titulo: "Início do prestador", resumo: "Resumo das solicitações, atendimentos e avaliações.", passos: ["Acompanhe os indicadores.", "Responda rapidamente às novas solicitações."], dica: "Perfis verificados recebem solicitações e podem publicar serviços." },
    "prestador/solicitacoes": { titulo: "Solicitações recebidas", resumo: "Pedidos de contratantes aguardando a sua resposta.", passos: ["Abra a solicitação para ver os detalhes.", "Aceite ou recuse o pedido."], dica: "Depois de aceito, o pedido passa para Atendimentos." },
    "prestador/solicitacao": { titulo: "Detalhe da solicitação", resumo: "Informações completas de um pedido.", passos: ["Verifique local e período.", "Aceite ou recuse o pedido.", "Depois de aceito, inicie o atendimento e conclua-o ao terminar."] },
    "prestador/atendimentos": { titulo: "Atendimentos", resumo: "Serviços aceitos e em andamento.", passos: ["Inicie o atendimento quando começar o serviço.", "Marque como concluído ao terminar.", "Cancele somente quando necessário: só é possível antes de iniciar o atendimento."] },
    "prestador/servicos": { titulo: "Meus serviços", resumo: "O seu catálogo de serviços.", passos: ["Cadastre um novo serviço.", "Publique para que apareça no seu perfil público.", "Serviços com atendimento em aberto não podem ser removidos."] },
    "prestador/servico-form": { titulo: "Cadastro de serviço", resumo: "Crie ou edite um serviço do catálogo.", passos: ["Preencha título, categoria, descrição, modalidade de atendimento e valor.", "Salve como rascunho e publique em Meus serviços quando estiver pronto."] },
    "prestador/historico": { titulo: "Histórico", resumo: "Atendimentos concluídos e cancelados.", passos: ["Use as abas para ver só os concluídos ou só os cancelados."] },
    "prestador/avaliacoes": { titulo: "Avaliações recebidas", resumo: "Notas e comentários dos contratantes.", passos: ["Acompanhe a sua média de notas."] },
    "prestador/perfil": { titulo: "Perfil profissional", resumo: "Dados exibidos no seu perfil público.", passos: ["Escolha primeiro o tipo de perfil: pessoa física pede CPF e nome completo; pessoa jurídica pede CNPJ, razão social e o CPF do responsável legal.", "O nome de exibição (ou nome fantasia) é opcional e é o que aparece no perfil público.", "Se você já tem perfil de contratante, os dados em comum vêm preenchidos: confira e salve.", "Informe categorias, especialidades e certificações.", "Adicione uma foto de perfil."] },
    "prestador/portfolio": { titulo: "Portfólio", resumo: "Imagens de trabalhos realizados.", passos: ["Adicione imagens com uma descrição curta.", "Remova imagens antigas quando quiser."] },
    "prestador/disponibilidade": { titulo: "Disponibilidade", resumo: "Dias e horários em que você atende.", passos: ["Marque os dias e defina os horários.", "Salve as alterações."] },

    "admin/dashboard": { titulo: "Indicadores", resumo: "Visão geral da plataforma.", passos: ["Acompanhe usuários, prestadores e serviços."] },
    "admin/usuarios": { titulo: "Usuários", resumo: "Gestão de todas as contas.", passos: ["Filtre por situação ou perfil.", "Ative ou desative contas."] },
    "admin/prestadores": { titulo: "Prestadores", resumo: "Verificação dos perfis profissionais.", passos: ["Filtre pelo status de verificação.", "Atualize a verificação diretamente na tabela."] },
    "admin/certificacoes": { titulo: "Certificações", resumo: "Análise dos comprovantes enviados pelos prestadores.", passos: ["Abra o comprovante e confira o código de registro.", "Aprove ou rejeite, informando o motivo."] },
    "admin/contratantes": { titulo: "Contratantes", resumo: "Gestão dos perfis de contratante.", passos: ["Filtre por tipo de pessoa."] },
    "admin/atendimentos": { titulo: "Atendimentos", resumo: "Acompanhamento de todos os atendimentos da plataforma.", passos: ["Pesquise ou filtre os atendimentos por status.", "Use Intervir apenas em casos excepcionais e informe uma justificativa de pelo menos 10 caracteres."], dica: "Atendimentos concluídos ou cancelados não podem ser alterados." },
    "admin/servicos": { titulo: "Serviços", resumo: "Moderação dos serviços cadastrados.", passos: ["Filtre por situação de publicação.", "Remova serviços indevidos."] },
    "admin/categorias": { titulo: "Categorias", resumo: "Categorias usadas pelos prestadores.", passos: ["Crie, edite, ative ou desative categorias."] },
    "admin/denuncias": { titulo: "Denúncias", resumo: "Denúncias registradas pelos usuários.", passos: ["Leia a denúncia e registre a providência.", "O autor é notificado quando ela é resolvida."] },

    "conta/configuracoes": { titulo: "Configurações", resumo: "Dados de acesso, senha, preferências e segurança.", passos: ["Altere nome, e-mail ou senha: para trocar o e-mail, informe a senha atual e confirme o link enviado ao novo endereço.", "Ajuste os avisos por e-mail, os avisos de novas solicitações, o menu lateral e as opções de acessibilidade.", "Inative ou solicite a exclusão da conta."] },
    "conta/notificacoes": { titulo: "Notificações", resumo: "Avisos sobre solicitações, avaliações e denúncias.", passos: ["Abra um aviso para ver o conteúdo relacionado: ele é marcado como lido.", "Use Marcar como lida em um aviso ou Marcar todas como lidas para limpar a lista."] },
    "conta/denuncias": { titulo: "Minhas denúncias", resumo: "Registre e acompanhe denúncias.", passos: ["Descreva o ocorrido e o envolvido.", "Acompanhe a situação e a providência do administrador."] }
};

export const PERGUNTAS = [
    { tema: "Conta", pergunta: "Como crio uma conta?", resposta: "Clique em Cadastre-se, preencha os seus dados e confirme o e-mail pelo link recebido." },
    { tema: "Conta", pergunta: "Posso entrar com a minha conta Google?", resposta: "Sim. Nas telas de login e de cadastro, use o botão do Google. Se já existir uma conta com o mesmo e-mail, ela passa a aceitar o login com Google. Para entrar também com senha, use Esqueci minha senha e crie uma." },
    { tema: "Conta", pergunta: "Esqueci a minha senha. O que faço?", resposta: "Na tela de login, clique em Esqueci minha senha e informe o seu e-mail para receber um link de redefinição." },
    { tema: "Conta", pergunta: "Posso ser contratante e prestador ao mesmo tempo?", resposta: "Sim. Uma mesma conta pode reunir os perfis de contratante e prestador. Use o menu lateral para alternar entre as áreas." },
    { tema: "Conta", pergunta: "Como inativo ou excluo a minha conta?", resposta: "Em Configurações, use Inativar conta ou Solicitar exclusão definitiva. A exclusão acontece após o prazo informado; para desistir, basta entrar novamente antes disso." },
    { tema: "Contratação", pergunta: "Como contrato um profissional?", resposta: "Pesquise o profissional, abra o perfil e clique em solicitar contratação. Informe o local e o período desejado e aguarde o aceite." },
    { tema: "Contratação", pergunta: "Posso cancelar uma solicitação?", resposta: "Sim, enquanto o pedido estiver pendente ou aceito. Em Minhas solicitações, abra o pedido e cancele. Depois que o prestador inicia o atendimento, não é mais possível cancelar." },
    { tema: "Contratação", pergunta: "O que significa cada status do atendimento?", resposta: "Solicitado: o pedido aguarda a resposta do prestador. Aceito: o prestador confirmou. Em andamento: o serviço começou. Concluído: o serviço terminou e pode ser avaliado. Cancelado: o pedido foi cancelado ou recusado." },
    { tema: "Contratação", pergunta: "Como avalio um serviço?", resposta: "Depois que o prestador marca o serviço como concluído, ele aparece em Avaliações. Escolha a nota e deixe um comentário. Em até 7 dias você pode editar a avaliação ou apagar o comentário." },
    { tema: "Prestador", pergunta: "O que significa o selo Verificado?", resposta: "O administrador conferiu os dados do prestador. Prestadores ainda não verificados também podem publicar serviços e receber solicitações; somente os rejeitados ficam impedidos." },
    { tema: "Prestador", pergunta: "Como publico um serviço?", resposta: "Em Meus serviços, cadastre o serviço e clique em publicar. Ele passa a aparecer no seu perfil público." },
    { tema: "Prestador", pergunta: "Por que não consigo remover um serviço?", resposta: "Serviços com atendimento em aberto (Solicitado ou Aceito) não podem ser removidos. Conclua ou cancele o atendimento antes." },
    { tema: "Segurança", pergunta: "Como faço uma denúncia?", resposta: "Em Minhas denúncias, descreva o ocorrido. Você é notificado quando o administrador registrar a providência." },
    { tema: "Acessibilidade", pergunta: "Quais recursos de acessibilidade existem?", resposta: "Pelo botão de acessibilidade (ou Alt + Shift + A) você aumenta o texto, ativa alto contraste, destaca links, aumenta o espaçamento, usa uma fonte para leitura, reduz animações, reforça o foco e usa escala de cinza. As escolhas ficam salvas neste navegador." },
    { tema: "Acessibilidade", pergunta: "Posso usar a plataforma só pelo teclado?", resposta: "Sim. Use Tab para navegar, Enter para ativar e Esc para fechar janelas. O link Pular para o conteúdo aparece ao pressionar Tab no início da página." }
];

export const CONTATO = {
    email: "encontreservicos.contato@gmail.com",
    horario: "Segunda a sexta, 9h às 18h"
};

export function ajudaDaTela(chave = chaveDaTela()) {
    return TELAS[chave] ?? { titulo: CONFIG.NOME_PLATAFORMA, resumo: "Use o menu para navegar entre as telas.", passos: [] };
}

// Busca sem diferenciar acentos nem maiúsculas
const normalizar = texto => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function buscarPerguntas(termo = "", tema = "") {
    const alvo = normalizar(termo.trim());
    return PERGUNTAS.filter(p => (!tema || p.tema === tema) && (!alvo || normalizar(`${p.pergunta} ${p.resposta} ${p.tema}`).includes(alvo)));
}

export const TEMAS = [...new Set(PERGUNTAS.map(p => p.tema))];