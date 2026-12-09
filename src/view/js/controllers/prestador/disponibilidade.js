// Tela 24: disponibilidade  ->  PUT /prestadores/:id  { disponibilidade: { aceitaUrgencia, diasTrabalho } }
import { $, html, comBotaoOcupado } from "../../utils/dom.js";
import { DIAS_SEMANA, rotulo } from "../../utils/formatar.js";
import { iniciarPainel } from "../../components/painel.js";
import { toast, toastErro } from "../../components/toast.js";
import * as prestadorService from "../../services/prestadorService.js";
import * as servicoService from "../../services/servicoService.js";

await iniciarPainel({ area: "prestador", pagina: "disponibilidade", titulo: "Disponibilidade" });

const form = $("#form-disponibilidade");
const perfil = await prestadorService.buscarMeuPerfil();
const diasTrabalho = perfil?.disponibilidade?.diasTrabalho ?? [];

form.elements.aceitaUrgencia.checked = Boolean(perfil?.disponibilidade?.aceitaUrgencia);

// diaSemana: 0 = Domingo ... 6 = Sábado (como no Model Prestador)
html($("#dias"), DIAS_SEMANA.map((nome, indice) => {
    const dia = diasTrabalho.find(d => d.diaSemana === indice);

    return `
        <div class="dia-config" data-dia="${indice}">
            <span class="interruptor"><input type="checkbox" data-ativo ${dia ? "checked" : ""} aria-label="Atendo ${nome}"><i></i></span>
            <strong>${nome}</strong>
            <div class="campo"><label class="sr">Início</label><input type="time" data-inicio value="${dia?.horaInicio ?? "08:00"}" ${dia ? "" : "disabled"}></div>
            <div class="campo"><label class="sr">Fim</label><input type="time" data-fim value="${dia?.horaFim ?? "18:00"}" ${dia ? "" : "disabled"}></div>
        </div>`;
}).join(""));

$("#dias").addEventListener("change", evento => {
    if (evento.target.matches("[data-ativo]")) {
        evento.target.closest("[data-dia]").querySelectorAll("input[type=time]").forEach(campo => { campo.disabled = !evento.target.checked; });
    }
});

const servicos = await servicoService.listarDoPrestador(perfil?._id);
const modalidades = ["presencial", "remoto", "hibrido"].map(m => [m, servicos.filter(s => s.modalidadeAtendimento === m).length]);

html($("#modalidades"), modalidades.map(([m, quantidade]) => `<div class="dia"><span>${rotulo("modalidadeAtendimento", m)}</span><span>${quantidade} serviço${quantidade === 1 ? "" : "s"}</span></div>`).join(""));

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const disponibilidade = {
        aceitaUrgencia: form.elements.aceitaUrgencia.checked,
        diasTrabalho: [...document.querySelectorAll("[data-dia]")]
            .filter(linha => linha.querySelector("[data-ativo]").checked)
            .map(linha => ({
                diaSemana: Number(linha.dataset.dia),
                horaInicio: linha.querySelector("[data-inicio]").value,
                horaFim: linha.querySelector("[data-fim]").value
            }))
    };

    if (disponibilidade.diasTrabalho.some(d => d.horaInicio >= d.horaFim)) {
        return toastErro(new Error("O horário de início deve ser anterior ao de término."));
    }

    try {
        await comBotaoOcupado(form.querySelector("[type=submit]"), () => prestadorService.salvarMeuPerfil(perfil, { disponibilidade }));
        toast("Disponibilidade atualizada.", "sucesso");
    } catch (erro) {
        toastErro(erro);
    }
});
