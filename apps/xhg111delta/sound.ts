import { createSynth, type Synth } from "voltaflora/engine";
import foldSpace from "./fold-space.vf?raw";

type SceneSound = {
  source?: string;
  seedbank?: string;
  document?: string;
  bindings: Record<string, string>;
};
type Settings = Record<string, number>;
type Specs = Record<string, [string, number, number, ...unknown[]]>;

const original: SceneSound = {
  source: "fold-space.vf",
  bindings: {
    twist: "space.A",
    scale: "space.B",
    reflection: "space.C",
    density: "space.D",
    hue: "light.A",
    strength: "light.B",
    opening: "light.C",
    depth: "light.D",
  },
};

function validate(ref: SceneSound, specs: Specs) {
  if (
    !ref ||
    typeof ref !== "object" ||
    [ref.source, ref.seedbank, ref.document].filter((v) => v !== undefined)
      .length !== 1 ||
    (ref.source !== undefined && ref.source !== original.source) ||
    (ref.seedbank !== undefined &&
      (typeof ref.seedbank !== "string" ||
        !/^[a-z0-9-]{1,128}$/.test(ref.seedbank))) ||
    (ref.document !== undefined &&
      (typeof ref.document !== "string" || !ref.document.trim()))
  )
    throw Error("Invalid Voltaflora reference");
  if (
    !ref.bindings ||
    typeof ref.bindings !== "object" ||
    Array.isArray(ref.bindings)
  )
    throw Error("Invalid Voltaflora bindings");
  const targets = new Set<string>();
  for (const [key, address] of Object.entries(ref.bindings)) {
    if (
      !Object.hasOwn(specs, key) ||
      typeof address !== "string" ||
      !address.includes(".") ||
      targets.has(address)
    )
      throw Error("Invalid Voltaflora binding for " + key);
    targets.add(address);
  }
}

async function resolveDocument(ref: SceneSound) {
  if (!ref.seedbank) return ref.document ?? foldSpace;
  const response = await fetch(
    "https://api.voltaflora.ahara.io/api/public/items/" +
      ref.seedbank +
      "/document",
  );
  if (!response.ok)
    throw Error("Could not load Seedbank project (" + response.status + ")");
  const { agentText } = await response.json();
  if (typeof agentText !== "string") throw Error("Missing Seedbank document");
  return agentText;
}

export function connect(
  button: HTMLButtonElement,
  specs: Specs,
  read: () => Settings,
  notify: (text: string) => void,
) {
  let ref = original;
  let synth: Synth | undefined;
  let text: string | undefined;
  let generation = 0;
  let active = false;
  let woken = false;

  function status(running: boolean, error?: string | null) {
    active = running;
    button.disabled = false;
    button.setAttribute("aria-pressed", String(running));
    button.textContent = running ? "Sound on" : "Sound";
    if (error) notify(error);
  }

  function update() {
    if (!synth) return;
    const settings = read();
    const values: Settings = {};
    for (const [key, address] of Object.entries(ref.bindings)) {
      const [, lo, hi] = specs[key];
      values[address] = (settings[key] - lo) / (hi - lo);
    }
    synth.setMany(values);
  }

  // Raise the bundled patch from silence to its written level.
  function swell(current: Synth) {
    if (ref.source !== original.source) return;
    const start = performance.now();
    const step = () => {
      if (synth !== current) return;
      const x = Math.min(1, (performance.now() - start) / 5000);
      current.set("vca.Level", 0.48 * x * x);
      if (x < 1) setTimeout(step, 40);
    };
    step();
  }

  function dispose() {
    generation++;
    synth?.dispose();
    synth = undefined;
    text = undefined;
    status(false);
  }

  button.onclick = async () => {
    if (active) return synth?.stop();
    woken = true;
    const id = generation;
    button.disabled = true;
    button.textContent = "Starting…";
    try {
      if (!synth) {
        const document = await resolveDocument(ref);
        if (id !== generation) return;
        text = document;
        synth = createSynth({
          document,
          sampleBaseUrl: "https://voltaflora.ahara.io",
          onStatusChange: (running, error) => {
            if (id === generation) status(running, error);
          },
        });
      }
      update();
      swell(synth);
      await synth.play();
      if (id === generation) update();
    } catch (error) {
      if (id !== generation) return;
      dispose();
      notify(error instanceof Error ? error.message : "Could not start sound");
    }
  };
  window.addEventListener("pagehide", dispose);

  return {
    scene: () => ref,
    restore(next: SceneSound = original) {
      validate(next, specs);
      if (JSON.stringify(next) === JSON.stringify(ref)) return;
      dispose();
      ref = next;
    },
    async standalone(scene: SceneSound) {
      if (!scene.seedbank) return scene;
      return {
        document: (scene === ref && text) || (await resolveDocument(scene)),
        bindings: scene.bindings,
      };
    },
    /** The visitor's first touch starts the sound. Later touches do nothing here. */
    wake() {
      if (woken) return false;
      button.click();
      return true;
    },
    frame() {
      if (active) update();
    },
  };
}
