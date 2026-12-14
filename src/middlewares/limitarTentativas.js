// Limita quantas vezes uma rota sensível (login, cadastro, redefinição de senha...) pode ser chamada
// por uma mesma origem em uma janela de tempo, para dificultar força bruta e envio em massa de e-mails.
// Os contadores ficam na memória do processo; com vários servidores, use um limitador compartilhado (ex.: Redis).
export function limitarTentativas({ janelaMs = 15 * 60 * 1000, max = 20, chave } = {}) {
    const registros = new Map();

    // Limpa os contadores vencidos sem manter o processo vivo
    const limpeza = setInterval(() => {
        const agora = Date.now();

        registros.forEach((registro, id) => {
            if (registro.expiraEm <= agora) {
                registros.delete(id);
            }
        });
    }, janelaMs);

    limpeza.unref?.();

    return function limitador(req, res, next) {
        if (process.env.LIMITE_TENTATIVAS === "desativado") {
            return next();
        }

        const id = `${req.ip}|${chave ? chave(req) : ""}`;
        const agora = Date.now();
        let registro = registros.get(id);

        if (!registro || registro.expiraEm <= agora) {
            registro = { total: 0, expiraEm: agora + janelaMs };
            registros.set(id, registro);
        }

        registro.total++;

        if (registro.total > max) {
            const segundos = Math.ceil((registro.expiraEm - agora) / 1000);
            res.set("Retry-After", String(segundos));
            return res.status(429).send({ erro: `Muitas tentativas. Aguarde ${Math.ceil(segundos / 60)} minuto(s) e tente novamente.` });
        }

        next();
    };
}

// Chave por e-mail informado: limita tentativas contra uma mesma conta mesmo trocando de caminho
export function chavePorEmail(req) {
    return typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
}
