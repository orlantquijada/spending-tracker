import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { stack } from "@/styles/stack";

/** Fields in a column, and their Save button. */
export function Form({
  children,
  onSave,
  pending,
}: {
  children: ReactNode;
  /** Missing until the fields can be saved. */
  onSave: (() => void) | undefined;
  pending: boolean;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // The account picker's sheet can sit inside another form.
        event.stopPropagation();
        onSave?.();
      }}
      {...stylex.props(stack.large)}
    >
      {children}
      <Button
        disabled={!onSave}
        fullWidth
        loading={pending}
        size="lg"
        type="submit"
      >
        Save
      </Button>
    </form>
  );
}
