/**
 * Petits utilitaires DOM partagés : création d'éléments, fenêtre de dialogue unique,
 * annonces pour lecteurs d'écran et notifications visuelles.
 */

/** Crée un élément : h("button", { class: "btn", onClick }, "Texte"). */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "class") el.className = value;
    else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2).toLowerCase(), value);
    else el.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : String(child));
  }
  return el;
}

const modal = document.getElementById("modal");
const modalBody = document.getElementById("modal-body");
const live = document.getElementById("sr-live");
const toasts = document.getElementById("toasts");
let onClose = null;

/**
 * Ouvre (ou remplace) le contenu de la fenêtre de dialogue.
 * <dialog> + showModal() gère nativement le piège de focus et la touche Échap.
 */
export function openModal({ eyebrow, title, content, onClose: closeCallback, variant }) {
  onClose = closeCallback ?? null;
  modal.dataset.variant = variant ?? "";
  modalBody.replaceChildren(
    h("header", { class: "modal-head" },
      h("div", {},
        eyebrow ? h("p", { class: "eyebrow" }, eyebrow) : null,
        h("h2", { id: "modal-title" }, title),
      ),
      h("button", { type: "button", class: "btn btn-icon", "aria-label": "Fermer", onClick: closeModal }, "✕"),
    ),
    h("div", { class: "modal-content" }, content),
  );
  if (!modal.open) modal.showModal();
  // Focus sur le premier élément utile du contenu plutôt que sur « Fermer ».
  const first = modalBody.querySelector(".modal-content [autofocus], .modal-content button:not([disabled]), .modal-content input");
  (first ?? modalBody.querySelector(".btn-icon")).focus();
}

export function closeModal() {
  if (modal.open) modal.close();
}

export function isModalOpen() {
  return modal.open;
}

modal.addEventListener("close", () => {
  const callback = onClose;
  onClose = null;
  // Sur l'écran titre, le jeu n'a pas encore la main : le rappel choisit où va le focus.
  // Si une autre vue a déjà pris le focus (vitrine d'une œuvre), on ne le lui vole pas.
  const focusLost = document.activeElement === document.body || modal.contains(document.activeElement);
  if (!document.body.classList.contains("is-title") && focusLost) document.getElementById("game").focus();
  callback?.();
});

/** Annonce un message aux lecteurs d'écran (région aria-live). */
export function announce(message) {
  live.textContent = "";
  requestAnimationFrame(() => (live.textContent = message));
}

/** Notification visuelle éphémère, doublée d'une annonce vocale. */
export function toast(message, kind = "info") {
  announce(message);
  const el = h("div", { class: `toast frame toast-${kind}` }, message);
  toasts.append(el);
  setTimeout(() => el.remove(), 3500);
}
