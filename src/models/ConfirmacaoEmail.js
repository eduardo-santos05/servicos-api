import mongoose from "mongoose";

const confirmacaoEmailSchema = new mongoose.Schema({
    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario",
        required: true
    },

    tokenHash: {
        type: String,
        required: true,
        unique: true
    },

    // Preenchido quando o pedido é de troca de e-mail de uma conta já confirmada
    novoEmail: {
        type: String,
        default: null,
        lowercase: true,
        trim: true
    },

    // O MongoDB apaga o documento sozinho depois desta data
    expiraEm: {
        type: Date,
        required: true,
        expires: 0
    }
}, {
    timestamps: { createdAt: "criadoEm", updatedAt: false }
});

const ConfirmacaoEmail = mongoose.model("ConfirmacaoEmail", confirmacaoEmailSchema);

export default ConfirmacaoEmail;
