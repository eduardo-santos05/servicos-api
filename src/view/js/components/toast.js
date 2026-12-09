import { icone } from "../utils/icones.js";
import { esc } from "../utils/formatar.js";

function area() {
    let el = document.querySelector(".toasts");

    if (!el) {
        el = document.createElement("div");
        el.className = "toasts";
        el.setAttribute("aria-live", "polite");
        document.body.append(el);
    }

    return el;
}

export function toast(mensagem, tipo = "") {
    const el = document.createElement("div");
    el.className = `toast ${tipo}`;
    el.innerHTML = `${icone(tipo === "erro" ? "x" : "check", 18)}<span>${esc(mensagem)}</span>`;
    area().append(el);

    setTimeout(() => {
        el.classList.add("saindo");
        setTimeout(() => el.remove(), 260);
    }, 3600);
}

export const toastErro = (erro) => toast(erro?.message ?? String(erro), "erro");
