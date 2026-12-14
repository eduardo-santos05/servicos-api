// Exibição de uma avaliação, igual em todas as telas
import { esc, data } from "../utils/formatar.js";

const PRAZO_EDICAO = 7 * 24 * 60 * 60 * 1000; // o mesmo prazo validado pela API

export const podeEditarAvaliacao = feedback =>
    !feedback.ocultadoEm && Date.now() - new Date(feedback.criadoEm) <= PRAZO_EDICAO;

export const dataAvaliacao = feedback =>
    data(feedback.criadoEm) + (feedback.editadoEm ? ` · editada em ${data(feedback.editadoEm)}` : "");

export const textoAvaliacao = (feedback, texto = feedback.comentario?.texto) =>
    feedback.ocultadoEm ? "<em>Comentário ocultado pela moderação.</em>" : esc(texto ?? "");
