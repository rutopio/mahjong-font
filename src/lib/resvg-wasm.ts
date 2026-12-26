import { initWasm } from "@resvg/resvg-wasm";

// Pages Functions share one Worker isolate and one resvg module instance.
let wasmReady: Promise<void> | null = null;

export function ensureResvgWasm(
  wasmModule: WebAssembly.Module | BufferSource
): Promise<void> {
  if (!wasmReady) {
    wasmReady = initWasm(wasmModule).catch((error) => {
      // The dev server reloads this module while resvg itself stays loaded.
      if (String(error).includes("Already initialized")) return;
      wasmReady = null;
      throw error;
    });
  }
  return wasmReady;
}
