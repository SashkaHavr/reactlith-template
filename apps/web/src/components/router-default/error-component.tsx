import {
  ErrorComponent as DefaultErrorComponent,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";

import { m } from "@reactlith-template/intl/messages";

import { Button, LinkButton } from "../ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "../ui/empty";

export function ErrorComponent({ error }: ErrorComponentProps) {
  const router = useRouter();
  const loading = useRouterState({ select: (state) => state.isLoading });

  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="default">
          {import.meta.env.DEV && <DefaultErrorComponent error={error} />}
        </EmptyMedia>
        <EmptyTitle>{m.routeDefault_error()}</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <div className="flex flex-wrap justify-center gap-2">
          <Button loading={loading} onClick={() => void router.invalidate()}>
            {m.routeDefault_retry()}
          </Button>
          <LinkButton variant="outline" to="/">
            {m.routeDefault_returnToHomePage()}
          </LinkButton>
        </div>
      </EmptyContent>
    </Empty>
  );
}
