"use client";

import Link from "next/link";
import { startTransition, useState } from "react";
import { moveCard } from "@/app/actions";
import { STAGES, stageName, type Stage } from "@/lib/board";

type Card = { id: string; title: string; day: string; cover: string | null; manual: Stage | null; calculated: Stage; finished: number; total: number };

/** Four columns of completed trips. Moving cards is for the laptop; a phone shows the same board to read. */
export function Board({ cards }: { cards: Card[] }) {
  const [over, setOver] = useState<Stage | null>(null);

  function move(tripId: string, stage: string) {
    const form = new FormData();
    form.set("tripId", tripId);
    form.set("stage", stage);
    startTransition(() => moveCard(form));
  }

  return (
    <div className="grid gap-8 lg:grid-cols-4 lg:gap-5">
      {STAGES.map(({ stage, name }) => {
        const here = cards.filter((c) => (c.manual ?? c.calculated) === stage);
        return (
          <section
            key={stage}
            aria-labelledby={`column-${stage}`}
            onDragOver={(e) => {
              e.preventDefault(); // allows a drop here
              setOver(stage);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const card = cards.find((c) => c.id === e.dataTransfer.getData("text/plain"));
              if (card && (card.manual ?? card.calculated) !== stage) move(card.id, stage);
            }}
            className={`flex min-w-0 flex-col gap-3 border-t-2 pt-3 lg:min-h-64 ${over === stage ? "border-water bg-white" : "border-band"}`}
          >
            <h2 id={`column-${stage}`} className="flex justify-between text-lg font-extrabold">
              {name} <span className="font-medium text-muted tabular-nums">{here.length}</span>
            </h2>
            {here.length === 0 && <p className="text-sm text-muted">Nothing here</p>}
            <ul className="flex flex-col gap-3">
              {here.map((c) => (
                <li
                  key={c.id}
                  draggable
                  onDragStart={(e) => {
                    if (!window.matchMedia("(min-width: 64rem)").matches) return e.preventDefault(); // a phone's long press would start one
                    e.dataTransfer.setData("text/plain", c.id);
                  }}
                  className="flex flex-col gap-2 border border-rule bg-white p-3 lg:cursor-grab"
                >
                  <Link href={`/trips/${c.id}/checklist`} draggable={false} className="group flex items-start gap-3">
                    {c.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element -- already small, and next/image can't send the login cookie
                      <img src={`/api/photos/${c.cover}/thumb`} alt="" width={56} height={56} loading="lazy" draggable={false} className="size-14 shrink-0 object-cover" />
                    ) : (
                      <span aria-hidden="true" className="size-14 shrink-0 border border-rule bg-paper" />
                    )}
                    <span className="min-w-0">
                      <span className="block font-extrabold break-words group-hover:underline">{c.title}</span>
                      <span className="block text-sm text-muted tabular-nums">{c.day}</span>
                      <span className="block text-sm tabular-nums">{c.total ? `${c.finished} of ${c.total} finished` : "No checklist yet"}</span>
                    </span>
                  </Link>
                  {c.manual && (
                    <p className="border-t border-rule pt-2 text-sm">
                      {c.manual === c.calculated
                        ? "You put it here."
                        : `You put it here. The checklist says ${stageName(c.calculated)}${c.finished < c.total ? `, with ${c.total - c.finished} left to do` : ""}.`}
                    </p>
                  )}
                  <label className="hidden flex-col gap-1 text-sm font-semibold lg:flex">
                    Move to
                    <select aria-label={`Move ${c.title} to`} value={c.manual ?? ""} onChange={(e) => move(c.id, e.target.value)} className="min-h-11 w-full border border-band bg-white px-2 text-base font-normal hover:border-water">
                      <option value="">Automatic</option>
                      {STAGES.map((s) => <option key={s.stage} value={s.stage}>{s.name}</option>)}
                    </select>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
