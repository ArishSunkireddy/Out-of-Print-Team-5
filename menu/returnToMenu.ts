import { menuUrl } from "./destinations";

export function isMenuConfirmationOpen(): boolean {
  return document.querySelector(".menu-return-dialog[open]") !== null;
}

export function returnToMenu(opener: HTMLButtonElement): void {
  if (isMenuConfirmationOpen()) return;

  const dialog = document.createElement("dialog");
  dialog.className = "menu-return-dialog";
  dialog.setAttribute("aria-labelledby", "menu-return-title");
  dialog.setAttribute("aria-describedby", "menu-return-description");
  dialog.innerHTML = `
    <h2 id="menu-return-title">Return to Main Menu?</h2>
    <p id="menu-return-description">Your current game progress, including answers and scores, will be lost. Are you sure you want to leave?</p>
    <div class="menu-return-actions">
      <button type="button" autofocus>Stay in Game</button>
      <button type="button">Return to Menu</button>
    </div>`;

  function dismiss() {
    dialog.close();
    dialog.remove();
    opener.focus();
  }

  const [stay, leave] = dialog.querySelectorAll("button");
  stay.onclick = dismiss;
  leave.onclick = () => {
    dismiss();
    window.location.assign(menuUrl);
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
