// Tela 3: perfil público do prestador
import { rota } from "../../config/api.js";
import { $, html, avatar } from "../../utils/dom.js";
import { esc, param, rotulo, preco, cidadeEstado, data, DIAS_SEMANA } from "../../utils/formatar.js";
import { montarCabecalho, faixaDemo } from "../../components/cabecalho.js";
import { iniciarAbas } from "../../components/abas.js";
import { estrelas } from "../../components/estrelas.js";
import { toastErro } from "../../components/toast.js";
import * as prestadorService from "../../services/prestadorService.js";
import * as servicoService from "../../services/servicoService.js";
import { obterToken } from "../../services/sessaoService.js";

montarCabecalho();
faixaDemo();
iniciarAbas();

async function carregar() {
    const id = param("id");
    let p;

    try {
        p = await prestadorService.buscarPrestador(id);
    } catch (erro) {
        $("#p-nome").textContent = "Prestador não encontrado";
        return toastErro(erro);
    }

    document.title = `${p.nomeExibicao} | Perfil do prestador`;

    html($("#p-foto"), avatar(p.nomeExibicao, p.fotoPerfilUrl, "g"));
    $("#p-nome").textContent = p.nomeExibicao;

    // A API devolve também prestadores ainda não verificados; o perfil indica a situação
    const verificado = prestadorService.estaVerificado(p);

    html($("#p-verificacao"), verificado
        ? '<span class="etiqueta verde"><i data-icone="escudo" data-tamanho="14"></i> Verificado</span>'
        : '<span class="etiqueta neutra">Não verificado</span>');
    $("#p-identificacao").textContent = `${rotulo("tipoPessoa", p.tipoPessoa)} · ${(p.categorias ?? []).map(c => c.nome).join(", ")}`;
    html($("#p-avaliacao"), estrelas(p.metricas?.mediaAvaliacoes ?? 0, p.metricas?.totalAvaliacoes ?? 0));
    $("#p-local").textContent = $("#p-local-2").textContent = cidadeEstado(p.endereco);
    $("#p-biografia").textContent = p.biografia || "Este prestador ainda não escreveu uma apresentação.";
    $("#p-media").textContent = Number(p.metricas?.mediaAvaliacoes ?? 0).toFixed(1).replace(".", ",");
    $("#p-total").textContent = p.metricas?.totalAvaliacoes ?? 0;
    $("#p-concluidos").textContent = p.metricas?.servicosConcluidos ?? 0;

    html($("#p-categorias"), (p.categorias ?? []).map(c => `<span class="etiqueta verde">${esc(c.nome)}</span>`).join(""));
    html($("#p-especialidades"), (p.especialidades ?? []).map(e => `<span class="etiqueta neutra">${esc(e)}</span>`).join(""));

    html($("#p-certificacoes"), (p.certificacoes ?? []).map(c => `
        <li class="linha entre">
            <span class="linha"><i data-icone="escudo" data-tamanho="18"></i>${esc(c.nome)}</span>
            <span class="status ${c.verificado ? "verificado" : "pendente"}">${c.verificado ? "Verificada" : "Em verificação"}</span>
        </li>`).join("") || '<li class="texto-pequeno">Nenhuma certificação informada.</li>');

    html($("#p-portfolio"), (p.portfolio ?? []).map(item => `
        <article class="cartao portfolio-item cartao-clicavel">
            <div class="portfolio-imagem">${item.imagemUrl ? `<img src="${esc(item.imagemUrl)}" alt="${esc(item.titulo)}">` : '<i data-icone="imagem" data-tamanho="34"></i>'}</div>
            <div class="portfolio-texto"><h3>${esc(item.titulo)}</h3><p class="texto-suave">${esc(item.descricao)}</p></div>
        </article>`).join("") || '<p class="texto-pequeno">Nenhum trabalho publicado no portfólio.</p>');

    const diasTrabalho = p.disponibilidade?.diasTrabalho ?? [];

    html($("#p-disponibilidade"), `
        ${p.disponibilidade?.aceitaUrgencia ? '<p class="etiqueta verde" style="margin-bottom:10px"><i data-icone="raio" data-tamanho="14"></i> Aceita atendimentos de urgência</p>' : ""}
        ${DIAS_SEMANA.map((nome, indice) => {
            const dia = diasTrabalho.find(d => d.diaSemana === indice);
            return `<div class="dia ${dia ? "" : "fechado"}"><span>${nome}</span><span>${dia ? `${dia.horaInicio} às ${dia.horaFim}` : "Não atende"}</span></div>`;
        }).join("")}`);

    const logado = Boolean(obterToken());
    const comLogin = (destino) => logado ? rota(destino) : rota(`pages/publico/login.html?voltar=${encodeURIComponent(destino)}`);
    const servicos = await servicoService.listarServicos().catch(() => []);

    // Serviços do catálogo publicados pelo prestador (GET /servicos)
    const catalogo = await servicoService.listarCatalogoPublicado(p._id, servicos);

    html($("#p-servicos"), catalogo.map(s => `
        <article class="item">
            <div>
                <h3>${esc(s.titulo)}</h3>
                <p class="texto-suave" style="margin-top:4px;white-space:pre-line">${esc(s.descricao)}</p>
                <div class="item-meta">
                    <span><i data-icone="etiqueta" data-tamanho="14"></i>${esc(s.categoria?.nome)}</span>
                    <span><i data-icone="local" data-tamanho="14"></i>${rotulo("modalidadeAtendimento", s.modalidadeAtendimento)}</span>
                    <span>${rotulo("tipoServico", s.tipoServico)}</span>
                    <span><strong>${preco(s.precificacao)}</strong></span>
                </div>
            </div>
            ${verificado ? `<div class="item-acoes"><a class="btn btn-p btn-primario" href="${comLogin(`pages/contratante/solicitar.html?prestador=${p._id}&servico=${s._id}`)}">Solicitar</a></div>` : ""}
        </article>`).join("") || '<p class="texto-pequeno">Este prestador ainda não publicou serviços. Você pode descrever o que precisa em "Solicitar contratação".</p>');

    // Comentários: vêm do feedback dos serviços concluídos deste prestador
    const avaliados = servicoService.avaliados(servicos.filter(s => String(s.prestadorId) === String(p._id)));

    html($("#p-comentarios"), avaliados.map(s => `
        <div class="comentario">
            <div class="linha entre">${estrelas(s.feedback.nota)}<span class="texto-pequeno">${data(s.feedback.criadoEm)}</span></div>
            <p>${esc(s.feedback.comentario?.texto)}</p>
            <span class="texto-pequeno">Serviço: ${esc(s.titulo)}</span>
        </div>`).join("") || '<p class="texto-pequeno">Este prestador ainda não recebeu comentários.</p>');

    // Botão para solicitar contratação (exige login como contratante e prestador verificado)
    if (verificado) {
        $("#p-solicitar").href = comLogin(`pages/contratante/solicitar.html?prestador=${p._id}`);
    } else {
        $("#p-solicitar").classList.add("oculto");
        $("#p-solicitar-texto").textContent = "Este prestador ainda não foi verificado pela plataforma e, por isso, não pode receber solicitações.";
    }

    // Registro de denúncia (POST /denuncias), disponível para usuários logados
    $("#p-denunciar").href = comLogin(`pages/conta/denuncias.html?denunciado=${encodeURIComponent(p.nomeExibicao)}`);
}

carregar();
