import { showReturnConfirmation } from "../../menu/returnToMenu";
import { addDivider, addPanel, addText } from "../../menu/konvaUi";
import { theme } from "../../menu/theme";
import Konva from "konva";
import type { PhraseTile } from "./data/poemChallenges";
import type { GameAction } from "./game/state";
import { shuffleTiles } from "./game/tiles";
import type { PoetryRoundInfo } from "./PoetryModel";

type Input = GameAction | { type: "finish" };
const { colors, fonts } = theme;
const margin = 30;

export class PoetryView {
  private stage: Konva.Stage;
  private layer = new Konva.Layer();
  // Native equivalents expose canvas text and controls to keyboards and assistive technology.
  private access = document.createElement("section");
  private controls = new Map<string, HTMLButtonElement>();
  private width = 0;
  private y = 0;
  private bankOrder: PhraseTile[] = [];
  private info?: PoetryRoundInfo;
  private finishLabel = "";
  private resize: ResizeObserver;

  constructor(
    private input: (action: Input) => void,
    containerID: string,
  ) {
    const container = document.getElementById(containerID)!;
    this.stage = new Konva.Stage({ container: containerID, width: 1, height: 1 });
    this.stage.add(this.layer);
    this.access.className = "poetry-access";
    this.access.setAttribute("aria-label", "Poetry Builder");
    container.prepend(this.access);
    this.resize = new ResizeObserver(() => {
      if (this.info && container.clientWidth !== this.stage.width())
        this.render(this.info, this.finishLabel);
    });
    this.resize.observe(container);
  }

  private box(x: number, y: number, width: number, height: number, fill: string, stroke?: string) {
    const rect = new Konva.Rect({
      x,
      y,
      width,
      height,
      fill,
      stroke,
      cornerRadius: theme.radius.panel,
      listening: false,
    });
    this.layer.add(rect);
    return rect;
  }

  private text(value: string, size = 20, color: string = colors.body, bold = false) {
    const node = new Konva.Text({
      x: margin * 2,
      y: this.y,
      width: this.width - margin * 4,
      text: value,
      align: "center",
      lineHeight: 1.18,
      fontSize: size,
      fill: color,
      fontFamily: bold && size >= 32 ? fonts.heading : fonts.body,
      fontStyle: bold ? "bold" : "normal",
      listening: false,
    });
    this.layer.add(node);
    const caption = document.createElement("p");
    caption.textContent = value;
    this.access.append(caption);
    this.y += node.height() + 8;
  }

  private button(
    label: string,
    x: number,
    y: number,
    w: number,
    h: number,
    act: () => void,
    options: { disabled?: boolean; pale?: boolean; accessible?: string } = {},
  ) {
    const group = new Konva.Group({ x, y, opacity: options.disabled ? 0.5 : 1 });
    const frame = new Konva.Rect({
      width: w,
      height: h,
      cornerRadius: theme.radius.button,
      fill: options.pale ? colors.panel : colors.accent,
      stroke: colors.highlight,
      strokeWidth: 1.5,
    });
    group.add(
      frame,
      new Konva.Text({
        width: w,
        height: h,
        padding: 3,
        text: label,
        fontSize: 17,
        fontFamily: fonts.body,
        fill: colors.text,
        align: "center",
        verticalAlign: "middle",
      }),
    );
    this.layer.add(group);
    const native = document.createElement("button");
    const name = options.accessible ?? label;
    native.textContent = name;
    native.disabled = !!options.disabled;
    native.onclick = act;
    native.onfocus = () => {
      frame.strokeWidth(4);
      const top = this.stage.container().getBoundingClientRect().top + y * this.stage.scaleY();
      if (top < 0 || top + h * this.stage.scaleY() > window.innerHeight)
        window.scrollBy(0, top - window.innerHeight / 2);
    };
    native.onblur = () => frame.strokeWidth(1.5);
    this.access.append(native);
    this.controls.set(name, native);
    if (!native.disabled) {
      group.on("click tap", act);
      group.on("mouseenter", () => {
        frame.fill(options.pale ? colors.border : colors.accentHover);
        this.stage.container().style.cursor = "pointer";
      });
      group.on("mouseleave", () => {
        frame.fill(options.pale ? colors.panel : colors.accent);
        this.stage.container().style.cursor = "";
      });
    }
    return group;
  }

  private action(label: string, act: () => void, disabled = false) {
    const w = Math.min(theme.button.size.width, this.width - 4 * margin);
    this.button(label, (this.width - w) / 2, this.y, w, theme.button.size.height, act, { disabled });
    this.y += theme.button.spacing;
  }

  render(info: PoetryRoundInfo, finishLabel: string): void {
    const previous = this.info;
    const focused = this.access.contains(document.activeElement)
      ? document.activeElement?.textContent
      : null;
    if (
      info.screen === "game" &&
      (previous?.screen !== "game" || previous.roundIndex !== info.roundIndex)
    )
      this.bankOrder = shuffleTiles(info.challenge.tiles);
    this.info = info;
    this.finishLabel = finishLabel;
    this.layer.destroyChildren();
    this.access.replaceChildren();
    this.controls.clear();
    this.stage.container().style.cursor = "";
    const pixels = this.stage.container().clientWidth;
    this.width = Math.max(520, pixels);
    const scale = pixels / this.width;
    this.stage.scale({ x: scale, y: scale });
    this.y = 12;
    if (info.screen !== "intro")
      this.returnToIntroAction("‹ Return to Introduction");
    if (info.screen === "feedback") this.y += 12;
    if (info.screen === "game" || info.screen === "feedback") {
      const round = "ROUND " + (info.roundIndex + 1) + "/" + info.totalRounds;
      const score = "SCORE " + info.score;
      const style = { x: margin, y: this.y, width: this.width - 2 * margin, size: 14, color: colors.highlight, bold: true };
      const label = addText(this.layer, round, style);
      addText(this.layer, score, { ...style, align: "right" });
      this.y += label.height() + 4;
      const caption = document.createElement("p");
      caption.textContent = round + " · " + score;
      this.access.append(caption);
    }
    const top = this.y;
    const backing = new Konva.Group();
    this.layer.add(backing);
    this.y += 22;
    switch (info.screen) {
      case "intro":
        this.intro(info.totalRounds);
        break;
      case "game":
        this.board(info);
        break;
      case "feedback":
        this.feedback(info);
        break;
      case "final":
        this.final(info);
        break;
    }
    addPanel(backing, margin, top, this.width - margin * 2, this.y - top + 18);
    addDivider(backing, this.width / 2, this.y + 3, 48);
    this.y += 32;
    this.stage.size({ width: pixels, height: Math.ceil(this.y * scale) });
    this.layer.draw();
    if (focused)
      (this.controls.get(focused) ?? [...this.controls.values()].find((b) => !b.disabled))?.focus();
    if (previous && previous.screen !== info.screen) window.scrollTo(0, 0);
  }

  private returnToIntroAction(label: string) {
    this.action(label, () => {
      showReturnConfirmation(this.controls.get(label)!, {
        title: "Return to Introduction?",
        description: "Returning to the introduction will reset your current progress and score.",
        confirmLabel: "Return to Introduction",
        onConfirm: () => this.input({ type: "return" }),
      });
    });
  }

  private intro(total: number) {
    this.text(total + "-ROUND SIDE QUEST", 15, colors.highlight);
    this.text("Poetry Builder", 46, colors.body, true);
    this.text("Iambic Pentameter", 25);
    this.text("Listen for the heartbeat of a poem.", 24, colors.highlight, true);
    this.text(
      "An iamb is a pair of syllables: one soft, then one strong. Poets call this an unstressed–stressed pattern.",
    );
    this.text(
      "Iambic pentameter places five of these pairs in one line—ten syllables marching in a steady rhythm.",
    );
    this.text("TAP THE BEAT", 15, colors.highlight);
    this.text("da-DUM · da-DUM · da-DUM · da-DUM · da-DUM", 21, colors.highlight, true);
    this.text(
      "Build " +
        total +
        " lines of verse by arranging each set of five phrase tiles into a meaningful sentence. Answers are checked against reviewed arrangements, not automatic meter analysis.",
    );
    this.action("Start Side Quest", () => this.input({ type: "start" }));
  }

  private board(info: PoetryRoundInfo) {
    const { challenge, slots } = info;
    this.text(challenge.trailName, 36, colors.body, true);
    this.text("Build a meaningful line by placing one two-syllable phrase in each space.");
    this.text("RHYTHM GUIDE     ·     soft → strong", 15, colors.highlight);
    this.text(challenge.feet.map(() => "da-DUM").join("   ·   "), 20, colors.highlight, true);
    const left = margin + 12,
      gap = 6,
      h = 56;
    const width = (this.width - 2 * left - gap * (slots.length - 1)) / slots.length;
    const xAt = (i: number) => left + i * (width + gap);
    const slotY = this.y;
    this.y += h + 16;
    const bankTop = this.y;
    const bankFrame = this.box(
      left - 4,
      bankTop - 3,
      this.width - 2 * left + 8,
      1,
      colors.background,
      colors.highlight,
    );
    this.text("PHRASE TILES", 16, colors.highlight, true);
    this.text("Drag tiles into the line or back here; click a tile for an alternative.", 17);
    const bankY = this.y;
    bankFrame.height(bankY + h - bankTop + 8);
    const targets = slots.map((_, i) => this.box(xAt(i), slotY, width, h, colors.panel, colors.highlight));
    const targetAt = (point: { x: number; y: number }) =>
      point.y >= slotY && point.y <= slotY + h
        ? slots.findIndex((_, i) => point.x >= xAt(i) && point.x <= xAt(i) + width)
        : -1;
    const overBank = (point: { x: number; y: number }) =>
      point.y >= bankTop && point.y <= bankY + h && point.x >= left && point.x <= this.width - left;
    const attachDrag = (group: Konva.Group, id: string, source: number) => {
      const home = group.position();
      group.draggable(true);
      group.on("dragstart", () => group.moveToTop());
      group.on("dragmove", () => {
        const point = this.layer.getRelativePointerPosition();
        if (!point) return;
        const target = targetAt(point);
        targets.forEach((rect, i) => rect.strokeWidth(i === target ? 6 : 1));
        bankFrame.strokeWidth(source >= 0 && overBank(point) ? 5 : 1);
      });
      group.on("dragend", () => {
        const pointer = this.layer.getRelativePointerPosition();
        group.position(home);
        if (!pointer) return;
        targets.forEach((rect) => rect.strokeWidth(1));
        bankFrame.strokeWidth(1);
        const index = targetAt(pointer);
        if (index >= 0) this.input({ type: "place", id, index });
        else if (source >= 0 && overBank(pointer)) {
          this.input({ type: "remove", index: source });
        }
      });
    };
    slots.forEach((id, i) => {
      const tile = challenge.tiles.find((t) => t.id === id);
      const group = this.button(
        i + 1 + "\n" + (tile?.text ?? "drop phrase"),
        xAt(i),
        slotY,
        width,
        h,
        () => {
          if (tile) this.input({ type: "remove", index: i });
        },
        {
          pale: true,
          accessible: tile ? tile.text + ", click to remove" : "Empty position " + (i + 1),
        },
      );
      if (tile) attachDrag(group, tile.id, i);
    });
    const unused = this.bankOrder.filter((tile) => !slots.includes(tile.id));
    unused.forEach((tile, i) => {
      const group = this.button(
        tile.text + "\nda-DUM",
        xAt(i),
        bankY,
        width,
        h,
        () => {
          this.input({ type: "place", id: tile.id, index: slots.indexOf(null) });
          this.controls.get(tile.text + ", click to remove")?.focus({ preventScroll: true });
        },
        { accessible: tile.text },
      );
      attachDrag(group, tile.id, -1);
    });
    if (!unused.length) this.text("All phrases are on the line. Check your work.", 18);
    this.y = bankY + h + 12;
    this.action("Reset Line", () => {
      if (!slots.some(Boolean)) return;
      showReturnConfirmation(this.controls.get("Reset Line")!, {
        title: "Reset Line?",
        description: "Return all phrases in this line to the tile bank?",
        confirmLabel: "Reset Line",
        variant: "reset",
        onConfirm: () => this.input({ type: "reset-line" }),
      });
    });
    this.action("Check Answer", () => this.input({ type: "check" }), !info.canCheck);
  }

  private feedback(info: PoetryRoundInfo) {
    const { result, challenge, slots, roundIndex, totalRounds } = info;
    const correct = result === "success";
    this.y += 10;
    this.text(correct ? "✓" : "?", 40, colors.highlight);
    this.y += 8;
    this.text(correct ? "A line well measured!" : "Nearly there, poet.", 34, colors.body, true);
    this.y += 16;
    if (correct) {
      this.text(
        "Your line matches one of the reviewed meaningful arrangements of these five iambic phrases.",
      );
      this.y += 16;
      const feet = slots.map((id) => challenge.feet[challenge.correctAnswer.indexOf(id!)]);
      const footWidth = (this.width - 2 * margin - 24) / feet.length;
      feet.forEach((foot, index) => {
        const style = {
          x: margin + 12 + index * footWidth,
          width: footWidth,
          align: "center",
          fontSize: 20,
          fontFamily: fonts.body,
          fill: colors.highlight,
          listening: false,
        };
        this.layer.add(
          new Konva.Text({ ...style, y: this.y, text: foot.unstressed }),
          new Konva.Text({ ...style, y: this.y + 24, text: foot.stressed, fontStyle: "bold" }),
        );
      });
      const line = document.createElement("p");
      line.textContent = feet.map((f) => f.unstressed + " " + f.stressed).join(" · ");
      this.access.append(line);
      this.y += 68;
      this.text("Why it works", 22, colors.body, true);
      this.text(
        "Lowercase syllables are unstressed; bold capitals are stressed. Read each foot as da-DUM, five times.",
      );
    } else {
      this.text(
        "This order does not match a reviewed arrangement. Keep related phrases together, then try again or continue.",
      );
      this.y += 22;
      this.hint(challenge.hint);
      this.y += 20;
      this.action("Try Again", () => this.input({ type: "retry" }));
    }
    this.y += 12;
    this.action(roundIndex + 1 === totalRounds ? "View Final Results" : "Next Round", () =>
      this.input({ type: "next" }),
    );
    this.y += 12;
  }

  private hint(message: string) {
    const style = {
      y: this.y,
      fontFamily: fonts.body,
      fontSize: 20,
      lineHeight: 1.18,
      fill: colors.body,
      listening: false,
    };
    const label = new Konva.Text({ ...style, text: "Hint: ", fontStyle: "bold" });
    const body = new Konva.Text({ ...style, text: message });
    const available = this.width - margin * 4;
    body.width(Math.min(body.width(), available - label.width()));
    label.x((this.width - label.width() - body.width()) / 2);
    body.x(label.x() + label.width());
    this.layer.add(label, body);
    this.y += body.height() + 8;

    const caption = document.createElement("p");
    const prefix = document.createElement("strong");
    prefix.textContent = "Hint:";
    caption.append(prefix, " " + message);
    this.access.append(caption);
  }

  private final({ score, totalRounds, strongFinish }: PoetryRoundInfo) {
    this.text("SIDE QUEST COMPLETE", 16, colors.highlight);
    if (strongFinish) this.text("Master of the measured line", 34, colors.body, true);
    this.text(
      "You completed all " +
        totalRounds +
        " poetry challenges and scored " +
        score +
        " out of " +
        totalRounds +
        ".",
    );
    this.text(score + " / " + totalRounds, 42, colors.highlight, true);
    this.text("LINES BUILT CORRECTLY", 16, colors.highlight);
    this.text(
      strongFinish ? "A steady poetic stride" : "Keep listening for the beat",
      24,
      colors.body,
      true,
    );
    this.text(
      strongFinish
        ? "You built meaningful lines from phrases that model the unstressed–stressed pulse of iambic pentameter."
        : "Read verse aloud and tap out five da-DUM pairs. Each attempt makes the meter easier to hear.",
    );
    this.action(this.finishLabel, () => this.input({ type: "finish" }));
    this.returnToIntroAction("Return to Introduction");
  }

  destroy() {
    this.resize.disconnect();
    this.access.remove();
    this.stage.destroy();
  }
}
