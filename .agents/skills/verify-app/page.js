// Adds `ui` to the page, so one `preview_evaluate` call can run several steps.
// Only vite.config.ts here loads it, so the real app never has it.
const CONTROLS =
  "a[href], button, input, select, textarea, [role=button], [role=link], [role=radio], [role=switch]";
// preview_evaluate gives up after 15 seconds and hides the reason, so fail first.
const TIMEOUT = 4000;

const tidy = (text) => (text ?? "").replace(/\s+/g, " ").trim();
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

function fail(message) {
  // The tool prints the stack, and only the message helps.
  throw Object.assign(new Error(message), { stack: message });
}

const nameOf = (element) =>
  tidy(
    element.getAttribute("aria-label") ||
      (element.getAttribute("aria-labelledby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id)?.innerText ?? "")
        .join(" ")
  ) || tidy(element.labels?.[0]?.innerText || element.innerText || element.placeholder);

/** The screen's text, then what's in each field. */
const screen = () =>
  [
    tidy(document.body.innerText),
    ...[...document.querySelectorAll("input, textarea")]
      .filter((field) => field.checkVisibility())
      .map((field) => `${nameOf(field)}: ${field.value || "empty"}`),
  ].join(" | ");

/** Why a person couldn't tap it, or nothing if they could. */
function blocked(element) {
  if (element.matches(":disabled, [aria-disabled=true], [aria-busy=true]")) {
    return "disabled";
  }
  // The date field is a see-through input over its text, so look at what holds it.
  const seen = element.matches("input") ? element.parentElement : element;
  if (!seen.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
    return "hidden";
  }
  const top = () => {
    const { height, left, top: y, width } = element.getBoundingClientRect();
    return document.elementFromPoint(left + width / 2, y + height / 2);
  };
  if (!element.contains(top())) {
    element.scrollIntoView({ behavior: "instant", block: "center" });
  }
  const hit = top();
  if (!element.contains(hit)) {
    return `covered by ${hit ? `"${nameOf(hit).slice(0, 40)}" <${hit.localName}>` : "the edge of the screen"}`;
  }
}

/** The one control with this whole name, or else the one that starts with it. */
function find(name) {
  const named = [...document.querySelectorAll(CONTROLS)].map((element) => [nameOf(element), element]);
  const whole = named.filter(([text]) => text === name);
  const found = whole.length ? whole : named.filter(([text]) => text.startsWith(`${name} `));
  const ready = found.filter(([, element]) => !blocked(element));
  if (ready.length === 1) {
    return { element: ready[0][1] };
  }
  const list = (some) => some.map(([text]) => `"${text}"`).join(", ");
  if (ready.length > 1) {
    return { problem: `${ready.length} controls match: ${list(ready)}. Use a whole name, or pass the element` };
  }
  return {
    problem: found.length
      ? `it is ${blocked(found[0][1])}`
      : `no such control. There are: ${list(named.filter(([text, element]) => text && !blocked(element)))}`,
  };
}

/** Waits until a control can be tapped and has stopped moving. */
async function ready(target) {
  const end = Date.now() + TIMEOUT;
  let last;
  for (;;) {
    const { element, problem } =
      typeof target === "string"
        ? find(target)
        : { element: target, problem: blocked(target) && `it is ${blocked(target)}` };
    const { x, y } = element?.getBoundingClientRect() ?? {};
    if (!problem && last === `${x} ${y}`) {
      return element;
    }
    last = problem ? undefined : `${x} ${y}`;
    if (Date.now() > end) {
      fail(`Can't tap "${typeof target === "string" ? target : nameOf(target)}": ${problem ?? "it keeps moving"}`);
    }
    await wait(50);
  }
}

function press(element) {
  const { height, left, top, width } = element.getBoundingClientRect();
  const at = { bubbles: true, cancelable: true, clientX: left + width / 2, clientY: top + height / 2, composed: true };
  const hit = document.elementFromPoint(at.clientX, at.clientY);
  hit.dispatchEvent(new PointerEvent("pointerdown", { ...at, isPrimary: true, pointerType: "mouse" }));
  if (hit.dispatchEvent(new MouseEvent("mousedown", at))) {
    element.focus();
  }
  hit.dispatchEvent(new PointerEvent("pointerup", { ...at, isPrimary: true, pointerType: "mouse" }));
  hit.dispatchEvent(new MouseEvent("mouseup", at));
  hit.dispatchEvent(new MouseEvent("click", { ...at, detail: 1 }));
}

window.ui = {
  /** Opens a screen by its address, without reloading the page. */
  open: (path) => history.pushState({}, "", path),

  /** Waits for text and for the screen to stop changing, then returns all of it. */
  async see(text) {
    const end = Date.now() + TIMEOUT;
    let last;
    for (;;) {
      const now = screen();
      if (now === last && now.includes(text)) {
        return now;
      }
      if (Date.now() > end) {
        fail(`"${text}" never showed. The screen says: ${now}`);
      }
      last = now;
      await wait(200);
    }
  },

  /** Taps controls in order, each by its name. */
  async tap(...names) {
    for (const name of names) {
      press(await ready(name));
    }
  },

  /** Replaces what's in a field. */
  async type(name, text) {
    const field = await ready(name);
    field.focus();
    const { set } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value");
    set.call(field, text);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(100);
    if (!field.isConnected || (text && !field.value)) {
      fail(`"${name}" lost the text`);
    }
  },
};
