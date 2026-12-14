function atualizarRotulos(raiz = document) {
    const rotulos = raiz.matches?.("label") ? [raiz, ...raiz.querySelectorAll("label")] : [...raiz.querySelectorAll("label")];

    rotulos.forEach(rotulo => {
        const campo = rotulo.htmlFor ? document.getElementById(rotulo.htmlFor) : rotulo.querySelector("input, select, textarea");

        if (!campo || ["hidden", "submit", "button", "reset", "radio", "checkbox"].includes(campo.type)) {
            return;
        }

        const marcador = rotulo.querySelector("[data-marcador-campo]");

        if (campo.disabled) {
            marcador?.remove();
            return;
        }

        const texto = [...rotulo.childNodes].filter(no => no !== marcador).map(no => no.textContent).join("").trim();
        const classe = campo.required ? "campo-obrigatorio" : "campo-opcional";

        if (marcador?.classList.contains(classe)) {
            return;
        }

        marcador?.remove();

        if (campo.required) {
            const estrela = document.createElement("span");
            estrela.dataset.marcadorCampo = "";
            estrela.className = classe;
            estrela.setAttribute("aria-hidden", "true");
            estrela.textContent = "*";
            rotulo.append(estrela);
        } else if (!/\(opcional\)$/i.test(texto)) {
            const opcional = document.createElement("span");
            opcional.dataset.marcadorCampo = "";
            opcional.className = classe;
            opcional.textContent = " (opcional)";
            rotulo.append(opcional);
        }
    });
}

atualizarRotulos();
new MutationObserver(mudancas => {
    for (const mudanca of mudancas) {
        if (mudanca.type === "childList") {
            if (mudanca.target.matches?.("label")) atualizarRotulos(mudanca.target);
            mudanca.addedNodes.forEach(no => {
                if (no.nodeType === Node.ELEMENT_NODE) atualizarRotulos(no);
            });
        } else if (mudanca.type === "attributes" && mudanca.target.matches("input, select, textarea")) {
            const rotulo = mudanca.target.labels?.[0];
            if (rotulo) atualizarRotulos(rotulo.parentElement);
        } else if (mudanca.type === "characterData") {
            const rotulo = mudanca.target.parentElement?.closest("label");
            if (rotulo) atualizarRotulos(rotulo);
        }
    }
}).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["required", "disabled"] });
