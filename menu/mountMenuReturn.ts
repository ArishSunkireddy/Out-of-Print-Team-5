import { returnToMenu } from "./returnToMenu";
import "./menuReturn.css";

// Keep native keyboard-accessible navigation outside Konva's replaceable container.
export function mountMenuReturn(): () => void {
  const navigation = document.createElement("nav");
  navigation.className = "game-menu-return";
  navigation.setAttribute("aria-label", "Game navigation");
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Return to Main Menu";
  const openConfirmation = () => returnToMenu(button);
  button.addEventListener("click", openConfirmation);
  // Preserve native button activation when a game listens for typing on window.
  navigation.onkeydown = (event) => event.stopPropagation();
  navigation.append(button);
  document.body.append(navigation);
  return () => {
    button.removeEventListener("click", openConfirmation);
    navigation.remove();
  };
}
