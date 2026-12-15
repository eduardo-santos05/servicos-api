// Tela 25: dashboard administrativo
import { $, html } from "../../utils/dom.js";
import { esc } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { animarContadores, indicador } from "../../components/contador.js";
import { listarUsuarios } from "../../services/usuarioService.js";
import { listarContratantes } from "../../services/contratanteService.js";
import { listarPrestadores, verificados } from "../../services/prestadorService.js";
import * as servicoService from "../../services/servicoService.js";
import { get } from "../../repositories/httpClient.js";

await iniciarPainel({ area: "admin", pagina: "dashboard", titulo: "Indicadores" });

const [usuarios, contratantes, prestadores, servicos, atendimentos] = await Promise.all([
    listarUsuarios().catch(() => []),
    listarContratantes().catch(() => []),
    listarPrestadores().catch(() => []),
    servicoService.listarServicos().catch(() => []),
    get("/atendimentos").catch(() => [])
]);

html($("#indicadores"), [
    indicador("usuarios", usuarios.length, "Usuários cadastrados", "azul"),
    indicador("usuario", contratantes.length, "Contratantes"),
    indicador("escudo", verificados(prestadores).length, `Prestadores verificados (de ${prestadores.length} cadastrados)`),
    indicador("maleta", servicos.length, "Serviços cadastrados", "ambar")
].join(""));

// Solicitações e atendimentos vêm de /atendimentos; /servicos traz só o catálogo publicado
const status = { "Solicitado": 0, "Aceito": 0, "Em andamento": 0, "Concluído": 0, "Cancelado": 0 };
atendimentos.forEach(a => { status[a.statusAtendimento]++; });
const maior = Math.max(...Object.values(status), 1);

html($("#por-status"), Object.entries(status).map(([nome, quantidade]) => `
    <div><b>${quantidade}</b><i data-altura="${Math.round(quantidade / maior * 80)}"></i><span>${nome}</span></div>`).join(""));

const porCategoria = {};
servicos.forEach(s => { porCategoria[s.categoria?.nome ?? "Sem categoria"] = (porCategoria[s.categoria?.nome ?? "Sem categoria"] ?? 0) + 1; });
const maiorCategoria = Math.max(...Object.values(porCategoria), 1);

html($("#por-categoria"), Object.entries(porCategoria).sort((a, b) => b[1] - a[1]).map(([nome, quantidade]) => `
    <div class="barra-linha"><span>${esc(nome)}</span><div class="barra"><i data-largura="${Math.round(quantidade / maiorCategoria * 100)}"></i></div><span>${quantidade}</span></div>`).join("")
    || '<p class="texto-pequeno">Nenhum serviço cadastrado.</p>');

// Indicadores de crescimento e atividade
const encerrados = status["Concluído"] + status["Cancelado"];
const resumo = servicoService.resumoAvaliacoes(atendimentos);
const limite = Date.now() - 30 * 86400000;

html($("#atividade"), [
    indicador("grafico", atendimentos.filter(s => new Date(s.criadoEm) >= limite).length, "Solicitações nos últimos 30 dias", "azul"),
    indicador("check", encerrados ? Math.round(status["Concluído"] / encerrados * 100) : 0, "% de serviços concluídos (entre encerrados)"),
    indicador("estrela", resumo.media, `Média de ${resumo.total} avaliações`, "ambar", 1)
].join(""));

animarContadores();
