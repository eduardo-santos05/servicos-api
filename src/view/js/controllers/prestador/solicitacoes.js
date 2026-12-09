// Tela 15: solicitações recebidas (aceitar ou recusar)
import { iniciarPaginaLista } from "../../components/paginaLista.js";

await iniciarPaginaLista({
    area: "prestador",
    pagina: "solicitacoes",
    titulo: "Solicitações recebidas",
    status: ["Solicitado"],
    urlDetalhe: "solicitacao.html",
    vazioTitulo: "Nenhuma solicitação pendente",
    vazioTexto: "Novas solicitações de contratantes aparecem nesta lista."
});
