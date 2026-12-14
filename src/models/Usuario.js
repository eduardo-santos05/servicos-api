import { nomePessoa } from "../utils/normalizarTexto.js";
import mongoose from "mongoose";

const usuarioSchema = new mongoose.Schema({
    nome: {
        type: String, set: nomePessoa,
        required: [true, "O nome é obrigatório"],
        trim: true
    },

    email: {
        type: String,
        required: [true, "O email é obrigatório"],
        unique: true,
        trim: true,
        lowercase: true
    },

    senhaHash: {
        type: String,
        required: true,
        select: false
    },

    // Identificador da conta Google vinculada (login com Google)
    googleId: {
        type: String,
        default: null,
        index: { unique: true, partialFilterExpression: { googleId: { $type: "string" } } }
    },

    perfis: {
        type: [{
            type: String,
            enum: ["contratante", "prestador", "admin"]
        }],
        default: [],
        validate: {
            validator: function (perfis) {
                return new Set(perfis).size === perfis.length;
            },
            message: "Não é permitido cadastrar perfis duplicados."
        }
    },

    contratanteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Contratante",
        default: null
    },

    prestadorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Prestador",
        default: null
    },

    preferencias: {
        avisosEmail: { type: Boolean, default: false },
        avisosSolicitacoes: { type: Boolean, default: true },
        sidebarRecolhida: { type: Boolean, default: false }
    },

    ativo: {
        type: Boolean,
        default: true
    },

    // Contas criadas antes da confirmação de e-mail existir são tratadas como confirmadas;
    // o cadastro grava false explicitamente até o usuário abrir o link recebido.
    // Quando a senha foi trocada ou redefinida pela última vez: sessões (tokens) emitidas antes disso deixam de valer
    senhaAlteradaEm: {
        type: Date,
        default: null
    },

    emailConfirmado: {
        type: Boolean,
        default: true
    },

    // Quem inativou a conta: o próprio usuário (pode reativar fazendo login) ou um administrador
    inativadoPor: {
        type: String,
        enum: ["usuario", "admin", null],
        default: null
    },

    inativadoEm: {
        type: Date,
        default: null
    },

    // Exclusão definitiva solicitada pelo usuário: a conta é apagada depois desta data
    exclusaoAgendadaPara: {
        type: Date,
        default: null,
        index: true
    }
}, {
    timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" },
    toJSON: {
        transform: (doc, ret) => {
            delete ret.senhaHash;
            delete ret.senhaAlteradaEm;
            return ret;
        }
    }
});

const Usuario = mongoose.model("Usuario", usuarioSchema);

export default Usuario;
