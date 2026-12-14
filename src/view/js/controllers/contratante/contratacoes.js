// Tela 10: minhas contratações (serviços aceitos pelos prestadores)
import { iniciarPaginaLista } from "../../components/paginaLista.js";

await iniciarPaginaLista({
    area: "contratante",
    pagina: "contratacoes",
    titulo: "Minhas contratações",
    status: ["Aceito", "Em andamento", "Concluído"],
    urlDetalhe: "contratacao.html",
    vazioTitulo: "Nenhuma contratação por aqui",
    vazioTexto: "Quando um prestador aceitar sua solicitação, ela aparece nesta lista."
});
