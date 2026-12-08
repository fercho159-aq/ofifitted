import { Reveal } from "@/components/ui/Reveal";
import { contact, waMessages, whatsappUrl } from "@/lib/site";

import { ProjectBriefForm } from "./ProjectBriefForm";

const DELIVERABLES = [
  "Propuesta de distribución sobre tu plano",
  "Selección de mobiliario y acabados",
  "Cotización desglosada por partida",
  "Calendario de fabricación y entrega",
];

/**
 * Cierre de la página — brief de proyecto (Fase 2 · H3 · parte 5c).
 *
 * Mantiene el `bg-ink-900` como fondo oscuro y la columna izquierda
 * tipo "qué recibes", pero actualiza al lenguaje del rediseño: eyebrow
 * con línea roja, titular en dos tonos, panel del formulario con línea
 * de acento superior. El panel del form se mantiene en paper para que
 * la gente perciba que entra en un "espacio claro de trabajo",
 * diferente del resto de la sección.
 *
 * Ancla: `#cotizar`.
 */
export function ProjectQuoteSection({ id = "cotizar" }: { id?: string }) {
  return (
    <section id={id} className="scroll-mt-24 bg-ink-900 text-white">
      <div className="container-page grid gap-12 py-20 md:py-28 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <Reveal>
          <p className="eyebrow flex items-center gap-3 text-accent-400">
            <span className="inline-block h-px w-10 bg-accent-400" />
            Cotiza tu proyecto
          </p>
          <h2 className="heading-section mt-4 text-white">
            Cuéntanos del espacio.{" "}
            <span className="text-sand-100/55">
              Te devolvemos el proyecto resuelto.
            </span>
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-white/70">
            Un especialista revisa tu brief y te contacta para afinar
            alcance. La propuesta no tiene costo ni compromiso.
          </p>

          <p className="eyebrow mt-10 mb-4 text-white/50">Qué recibes</p>
          <ul className="space-y-3">
            {DELIVERABLES.map((item) => (
              <li
                key={item}
                className="flex gap-3 text-sm text-white/85"
              >
                <span
                  aria-hidden
                  className="mt-2 h-px w-5 shrink-0 bg-accent-400"
                />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-10 border-t border-white/15 pt-6 text-sm text-white/60">
            <p>¿Prefieres hablar primero?</p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              <a
                href={whatsappUrl(waMessages.consult)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-white underline-offset-4 hover:underline"
              >
                Agendar asesoría por WhatsApp
              </a>
              {contact.office.slice(0, 1).map((phone) => (
                <a
                  key={phone.tel}
                  href={`tel:${phone.tel}`}
                  className="tabular-nums text-white underline-offset-4 hover:underline"
                >
                  {phone.label} {phone.value}
                </a>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          {/* Línea de acento roja arriba del panel: micro-detalle que
              alinea este cierre con el hero y el video reel (todos
              marcados por un filamento del rojo de marca). */}
          <div className="relative bg-paper p-6 text-ink-900 md:p-10">
            <span
              aria-hidden
              className="absolute top-0 left-0 h-[2px] w-16 bg-accent-600"
            />
            <ProjectBriefForm />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
