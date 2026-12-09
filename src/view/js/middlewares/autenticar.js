// Middlewares de página: equivalentes a autenticar.js e somenteAdmin.js do back end
import { rota } from "../config/api.js";
import { obterToken, obterUsuario, atualizarUsuarioDaSessao, temPerfil, areaInicial } from "../services/sessaoService.js";

// Interrompe o controller enquanto o navegador redireciona
function redirecionar(caminho) {
    location.replace(rota(caminho));
    return new Promise(() => {});
}

export async function autenticar() {
    if (!obterToken()) {
        return await redirecionar("pages/publico/login.html");
    }

    try {
        return await atualizarUsuarioDaSessao();
    } catch (erro) {
        if (erro.status === 401) {
            return await redirecionar("pages/publico/login.html");
        }

        return obterUsuario();
    }
}

export async function somenteAdmin(usuario) {
    if (!temPerfil(usuario, "admin")) {
        await redirecionar(areaInicial(usuario));
    }
}

// Áreas de contratante e prestador exigem o perfil correspondente criado
export async function exigirPerfil(usuario, perfil) {
    if (!temPerfil(usuario, perfil)) {
        await redirecionar(`pages/${perfil}/perfil.html`);
    }
}

export { redirecionar };
