import Konva from "konva";
import { addHeader } from "../../menu/konvaUi";
import { loadFonts } from "../../menu/fonts";
import { theme } from "../../menu/theme";
import { menuUrl } from "../../menu/destinations";
import { mountMenuReturn } from "../../menu/mountMenuReturn";
import { PoetryController } from "./PoetryController";
import "./index.css";

document.body.style.backgroundColor = theme.colors.background;
await loadFonts();

const header = document.getElementById("poetry-header")!;
const headerStage = new Konva.Stage({ container: header.id, width: 1, height: 1 });
const headerLayer = new Konva.Layer({ listening: false });
headerStage.add(headerLayer);
function drawHeader() {
  const width = header.clientWidth;
  if (!width) return;
  const scale = Math.min(1, width / 440);
  headerLayer.destroyChildren();
  headerLayer.scale({ x: scale, y: scale });
  const bottom = addHeader(headerLayer, width / scale, {
    seal: "P",
    kicker: "Out of Print",
    title: "Poetry Builder",
    rightText: width >= 600 ? "Iambic Pentameter" : "",
  });
  headerStage.size({ width, height: Math.ceil((bottom + 2) * scale) });
  headerLayer.draw();
}
drawHeader();
const headerResize = new ResizeObserver(() => {
  if (header.clientWidth !== headerStage.width()) drawHeader();
});
headerResize.observe(header);

const fromWorksheet = new URLSearchParams(window.location.search).get("from") === "worksheet";
const unmountMenuReturn = mountMenuReturn();
const poetry = new PoetryController({
  onComplete: () =>
    fromWorksheet ? () => window.location.assign(menuUrl + "#worksheet") : undefined,
});
poetry.start();

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    headerResize.disconnect();
    headerStage.destroy();
    poetry.destroy();
    unmountMenuReturn();
  });
