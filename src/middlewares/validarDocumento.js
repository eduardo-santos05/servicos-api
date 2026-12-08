export default function validarDocumento(req, res, next) {
    let documento = req.body.documento

    if (req.method === "PUT" && documento === undefined) {
        return next();
    }

    if (documento === undefined || documento === null || String(documento).trim() === "") {
        return res.status(400).json({ error: "Documento não fornecido" })
    }

    documento = String(documento).trim().replace(/[.\-/\s]/g, "") // Converte para string e remove espaços e caracteres de formatação

    if (!/^\d+$/.test(documento)) { // Verifica se contém apenas números
        return res.status(400).json({ error: "Documento deve conter apenas números" })
    }

    function validarCPF(cpf) {
        if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) { // Verifica se o CPF tem 11 dígitos e não é uma sequência de números iguais
            return false
        }

        let soma = 0;

        for (let i = 0; i < 9; i++) {
            soma += Number(cpf[i]) * (10 - i)
        }

        let resto = (soma * 10) % 11
        let digito1 = resto === 10 ? 0 : resto

        if (digito1 !== Number(cpf[9])) {
            return false
        }

        soma = 0

        for (let i = 0; i < 10; i++) {
            soma += Number(cpf[i]) * (11 - i)
        }

        resto = (soma * 10) % 11;
        let digito2 = resto === 10 ? 0 : resto

        return digito2 === Number(cpf[10])
    }

    function validarCNPJ(cnpj) {
        if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) { // Verifica se o CNPJ tem 14 dígitos e não é uma sequência de números iguais
            return false
        }

        function calcularDigito(base, pesos) {
            const soma = base.split("").reduce((total, numero, index) => { return total + Number(numero) * pesos[index] }, 0)
            const resto = soma % 11
            return resto < 2 ? 0 : 11 - resto
        }

        const base = cnpj.substring(0, 12)
        const digito1 = calcularDigito(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
        const baseCompleta = base + digito1
        const digito2 = calcularDigito(baseCompleta, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])

        return (digito1 === Number(cnpj[12]) && digito2 === Number(cnpj[13]))
    }

    if (documento.length === 11) {
        if (!validarCPF(documento)) {
            return res.status(400).json({ error: "CPF inválido" })
        }
    } else if (documento.length === 14) {
        if (!validarCNPJ(documento)) {
            return res.status(400).json({ error: "CNPJ inválido" })
        }
    } else {
        return res.status(400).json({ error: "Documento deve ser um CPF ou CNPJ válido" })
    }

    req.body.documento = documento // Disponibiliza o documento normalizado

    next();
}