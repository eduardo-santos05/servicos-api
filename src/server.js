import mongoose from "./config/conexao.js";
import router from "./app.js";

let port = process.env.PORT || 3000;

router.listen(port, () => {
    console.log(`API rodando na porta: ${port}`);
});
