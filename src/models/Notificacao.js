import mongoose from "mongoose";

const notificacaoSchema = new mongoose.Schema({
    // Usuário que recebe a notificação
    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario",
        required: true
    },

    titulo: {
        type: String,
        required: [true, "O título da notificação é obrigatório"],
        trim: true
    },

    texto: {
        type: String,
        required: [true, "O texto da notificação é obrigatório"],
        trim: true
    },

    // Assunto da notificação: Solicitação, Avaliação, Conta...
    evento: {
        type: String,
        trim: true,
        default: "Conta"
    },

    // Página do front end relacionada (caminho a partir da pasta src/view)
    link: {
        type: String,
        trim: true,
        default: "pages/conta/notificacoes.html"
    },

    lida: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" }
});

notificacaoSchema.index({ usuarioId: 1, criadoEm: -1 });

const Notificacao = mongoose.model("Notificacao", notificacaoSchema);

export default Notificacao;
