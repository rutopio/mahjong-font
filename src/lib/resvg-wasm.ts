import { initWasm } from "@resvg/resvg-wasm";

// Pages Functions share one Worker isolate and one resvg module instance.
let wasmReady: Promise<void> | null = null;

export function ensureResvgWasm(
  wasmModule: WebAssembly.Module | BufferSource
): Promise<void> {
  if (!wasmReady) {
    wasmReady = initWasm(wasmModule).catch((error) => {
      wasmReady = null;
      throw error;
    });
  }
  return wasmReady;
}
