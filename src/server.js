import mongoose from "./config/conexao.js";
import router from "./app.js";
import { excluirContasVencidas } from "./services/contaService.js";
import { criarCategoriasPadrao } from "./services/categoriaService.js";
import { verificarSmtp } from "./utils/enviarEmail.js";

let port = process.env.PORT || 3000;

router.listen(port, () => {
    console.log(`API rodando na porta: ${port}`);
    verificarSmtp();
});

// Catálogo inicial de categorias: gravado apenas na primeira inicialização com o banco
try {
    const total = await criarCategoriasPadrao();
    if (total) console.log(`[Categorias] ${total} categoria(s) do catálogo inicial criada(s)`);
} catch (erro) {
    console.error(`[Categorias] ${erro.message}`);
}

// Exclusão definitiva das contas cujo prazo terminou: na inicialização e a cada hora
async function rodarExclusoes() {
    try {
        const total = await excluirContasVencidas();
        if (total) console.log(`[Exclusão] ${total} conta(s) excluída(s) definitivamente`);
    } catch (erro) {
        console.error(`[Exclusão] ${erro.message}`);
    }
}

setTimeout(rodarExclusoes, 10 * 1000);
setInterval(rodarExclusoes, 60 * 60 * 1000);
