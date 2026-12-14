import { linha, paragrafo, local, uf, cep, REGRA_CEP, REGRA_UF } from "../utils/normalizarTexto.js";
import mongoose from "mongoose";

let prestadorSchema = new mongoose.Schema({
    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario",
        required: true,
        unique: true
    },

    tipoPessoa: {
        type: String,
        enum: ["PF", "PJ"],
        required: [true, "O tipo da pessoa é obrigatório"]
    },

    nomeExibicao: { // Nome comercial ou Nome Fantasia (opcional para a pessoa: o service copia o nome formal quando vem vazio)
        type: String,
        required: [true, "O nome de exibição é obrigatório"],
        trim: true,
        index: "text"
    },

    // Nome formal: nome completo (PF) ou razão social (PJ)
    razaoSocialOuNomeCompleto: {
        type: String,
        required: true,
        trim: true
    },

    // Documento titular único: CPF (PF) ou CNPJ (PJ)
    documento: {
        type: String,
        required: [true, "O documento de CPF ou CNPJ é obrigatório"],
        unique: true
    },

    // PJ: CPF do responsável legal
    cpfResponsavel: {
        type: String,
        default: null
    },

    biografia: {
        type: String, set: paragrafo,
        maxlength: 1000
    },

    fotoPerfilUrl: {
        type: String
    },

    contato: {
        telefone: { type: String, required: [true, "O telefone de contato é obrigatório"] },
        whatsapp: { type: String },
        emailComercial: { type: String, lowercase: true, trim: true }
    },

    endereco: {
        cep: { type: String, set: cep, match: REGRA_CEP, required: [true, "O CEP é obrigatório"] },
        logradouro: { type: String, set: local, required: [true, "O logradouro é obrigatório"] },
        numero: { type: String, set: linha },
        complemento: { type: String, set: linha },
        bairro: { type: String, set: local, required: [true, "O bairro é obrigatório"] },
        cidade: { type: String, set: local, required: [true, "A cidade é obrigatória"] },
        estado: { type: String, set: uf, enum: REGRA_UF, required: [true, "O estado é obrigatório"], maxlength: 2 },
    },

    categorias: [{
        id: { type: mongoose.Schema.Types.ObjectId, ref: "Categoria" },
        nome: String
    }],

    especialidades: [{ type: String }],

    certificacoes: [{
        nome: String,
        codigoRegistro: String,
        documentoUrl: String, // comprovante (data URL: PDF ou imagem)
        documentoEnviadoEm: Date,
        verificado: { type: Boolean, default: false }, // aprovada pelo administrador
        rejeitado: { type: Boolean, default: false },
        motivoRejeicao: String
    }],

    portfolio: [{
        titulo: { type: String, set: linha },
        descricao: { type: String, set: paragrafo },
        imagemUrl: String
    }],

    disponibilidade: {
        aceitaUrgencia: { type: Boolean, default: false },
        diasTrabalho: [{
            diaSemana: { type: Number, min: 0, max: 6 }, // 0 = Domingo, 6 = Sábado
            horaInicio: String,
            horaFim: String
        }]
    },

    statusVerificacao: {
        type: String,
        enum: ["pendente", "em_analise", "verificado", "rejeitado"],
        default: "pendente"
    },

    metricas: {
        mediaAvaliacoes: { type: Number, default: 0, min: 0, max: 5 },
        totalAvaliacoes: { type: Number, default: 0 },
        servicosConcluidos: { type: Number, default: 0 },
    },

    ativo: {
        type: Boolean,
        default: true
    },

},
{
    timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" }
});

prestadorSchema.index({ 'categorias.id': 1, statusVerificacao: 1, ativo: 1 });
prestadorSchema.index({ 'metricas.mediaAvaliacoes': -1 });

let Prestador = mongoose.model("Prestador", prestadorSchema);

export default Prestador;
