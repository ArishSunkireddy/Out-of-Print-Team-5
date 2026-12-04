import { menuUrl } from "./destinations";

export function isMenuConfirmationOpen(): boolean {
  return document.querySelector(".menu-return-dialog[open]") !== null;
}

export function returnToMenu(opener: HTMLButtonElement): void {
  showReturnConfirmation(opener, {
    title: "Return to Main Menu?",
    description:
      "Your current game progress, including answers and scores, will be lost. Are you sure you want to leave?",
    confirmLabel: "Return to Menu",
    onConfirm: () => window.location.assign(menuUrl),
  });
}

export function showReturnConfirmation(
  opener: HTMLButtonElement,
  options: { title: string; description: string; confirmLabel: string; variant?: "reset"; onConfirm: () => void },
): void {
  if (isMenuConfirmationOpen()) return;

  const dialog = document.createElement("dialog");
  dialog.className = "menu-return-dialog";
  dialog.setAttribute("aria-labelledby", "menu-return-title");
  dialog.setAttribute("aria-describedby", "menu-return-description");
  dialog.innerHTML = `
    <h2 id="menu-return-title"></h2>
    <p id="menu-return-description"></p>
    <div class="menu-return-actions">
      <button type="button" autofocus>Stay in Game</button>
      <button type="button"></button>
    </div>`;

  function dismiss() {
    dialog.close();
    dialog.remove();
    opener.focus();
  }

  const [stay, leave] = dialog.querySelectorAll("button");
  dialog.querySelector("h2")!.textContent = options.title;
  dialog.querySelector("p")!.textContent = options.description;
  leave.textContent = options.confirmLabel;
  if (options.variant === "reset") {
    stay.before(leave);
    stay.textContent = "Cancel";
    stay.classList.add("reset-line-cancel");
  }
  stay.onclick = dismiss;
  leave.onclick = () => {
    dismiss();
    options.onConfirm();
  };
  dialog.oncancel = (event) => {
    event.preventDefault();
    dismiss();
  };
  // Poe handles typing at window level. Keep dialog keystrokes inside the dialog.
  dialog.onkeydown = (event) => event.stopPropagation();
  document.body.append(dialog);
  dialog.showModal();
  stay.focus();
}
