// Tela 7: encontrar profissionais (dentro da área do contratante)
import { iniciarPainel } from "../../components/painel.js";
import { iniciarPesquisa } from "../../components/pesquisa.js";

await iniciarPainel({ area: "contratante", pagina: "encontrar", titulo: "Encontrar profissionais" });
iniciarPesquisa();
