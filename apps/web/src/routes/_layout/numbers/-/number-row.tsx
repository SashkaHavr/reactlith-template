import { useAtomSet } from "@effect/atom-react";
import { ArrowRightIcon, PencilIcon, Trash2Icon } from "lucide-react";

import type { NumbersGetOutput } from "@reactlith-template/api-contract/features/numbers";
import { m } from "@reactlith-template/intl/messages";
import { Button, LinkButton } from "~/components/ui/button";
import { deleteNumberAtom, updateNumberAtom } from "~/queries/numbers";

export function NumberRow({ number }: { number: typeof NumbersGetOutput.Type }) {
  const updateNumber = useAtomSet(updateNumberAtom(number.id));
  const deleteNumber = useAtomSet(deleteNumberAtom(number.id));

  return (
    <div className="flex items-center gap-2">
      <p className="min-w-8 flex-1 text-xl font-bold">{number.number}</p>
      <Button
        aria-label={m.example_updateNumberValue({ value: number.number })}
        size="icon"
        variant="outline"
        onClick={() => updateNumber({ number: Math.floor(Math.random() * 100) })}
      >
        <PencilIcon />
      </Button>
      <Button
        aria-label={m.example_deleteNumberValue({ value: number.number })}
        size="icon"
        variant="destructive-outline"
        onClick={() => deleteNumber()}
      >
        <Trash2Icon />
      </Button>
      <LinkButton
        aria-label={m.example_viewNumberValue({ value: number.number })}
        params={{ numberId: number.id }}
        size="icon"
        to="/numbers/$numberId"
        variant="outline"
      >
        <ArrowRightIcon />
      </LinkButton>
    </div>
  );
}
