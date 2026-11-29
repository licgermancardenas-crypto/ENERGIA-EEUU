import { readFileSync } from "node:fs";
import path from "node:path";

import Link from "next/link";

import { type CreditoImagen, Historia, type Placeholder } from "@/components/historia";
import { etapasHistoria } from "@/lib/historia";

export const metadata = { title: "Del pozo al surtidor · Pulso Energético de EE. UU." };

export default function PaginaHistoria() {
  const pub = (f: string) => JSON.parse(readFileSync(path.join(process.cwd(), "public/historia", f), "utf-8"));
  const creditos = pub("creditos.json") as Record<string, CreditoImagen>;
  const placeholders = pub("placeholders.json") as Record<string, Placeholder>;
  return (
    <div className="bg-[#05080f] text-white">
      <header className="mx-auto max-w-[1280px] px-6 pb-2 pt-10 lg:px-16">
        <Link href="/" className="text-xs text-[#9db7dd] hover:text-white">← Portada</Link>
        <p className="mt-4 text-[11px] font-semibold tracking-wide text-[#f08a4b]">PULSO ENERGÉTICO DE EE. UU. · HISTORIA</p>
        <h1 className="mt-1 text-4xl font-semibold sm:text-5xl">Del pozo al surtidor</h1>
        <p className="mt-3 max-w-2xl text-sm text-[#e9dccf]">
          Cinco etapas del petróleo en EE. UU., cada una con su último dato oficial. Bajá para recorrerlas.
        </p>
      </header>
      <Historia etapas={etapasHistoria()} creditos={creditos} placeholders={placeholders} />
      <footer className="px-6 pb-8 text-[11px] text-[#9db7dd]">
        <div className="mx-auto max-w-[1280px]">
          <p className="font-semibold text-[#c9d4e5]">Imágenes ilustrativas (Wikimedia Commons)</p>
          <ul className="mt-1 grid gap-0.5">
            {Object.entries(creditos).map(([k, c]) => (
              <li key={k}>
                <a className="underline underline-offset-2 hover:text-white" href={c.pagina}>{c.titulo}</a> · {c.autor} ·{" "}
                {c.licencia_url ? <a className="underline underline-offset-2 hover:text-white" href={c.licencia_url}>{c.licencia}</a> : c.licencia}
              </li>
            ))}
          </ul>
          <p className="mt-1">Detalle completo en IMAGE_CREDITS.md del repositorio. Ninguna imagen fue generada por IA. Datos: EIA (API v2) · Autor: Germán Cárdenas.</p>
        </div>
      </footer>
    </div>
  );
}
