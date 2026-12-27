import { Field as BaseField } from "@base-ui/react/field";
import * as stylex from "@stylexjs/stylex";
import { createContext, use } from "react";
import { useHiddenText } from "@/shared/hide-amounts";
import { colors, layout, text } from "@/styles/tokens.stylex";

// Base UI wires the label, description, and error to the control by id. This
// only carries `invalid` down, so the control can draw its red border.
const Invalid = createContext(false);
export const useFieldInvalid = () => use(Invalid);

export interface FieldProps
  extends Omit<BaseField.Root.Props, "className" | "style"> {
  invalid?: boolean;
}

export function Field({ invalid = false, ...props }: FieldProps) {
  return (
    <Invalid value={invalid}>
      <BaseField.Root
        invalid={invalid}
        {...props}
        {...stylex.props(styles.field)}
      />
    </Invalid>
  );
}

export function FieldLabel(
  props: Omit<BaseField.Label.Props, "className" | "style">
) {
  return <BaseField.Label {...props} {...stylex.props(styles.label)} />;
}

export function FieldDescription({
  children,
  ...props
}: Omit<BaseField.Description.Props, "className" | "style">) {
  const shown = useHiddenText(children);
  return (
    <BaseField.Description {...props} {...stylex.props(styles.description)}>
      {shown}
    </BaseField.Description>
  );
}

/**
 * Shows while the Field is `invalid`. When it isn't, Base UI's own validity
 * checks decide (`match={true}` would always show it).
 */
export function FieldError(
  props: Omit<BaseField.Error.Props, "className" | "style">
) {
  return (
    <BaseField.Error
      match={useFieldInvalid()}
      {...props}
      {...stylex.props(styles.error)}
    />
  );
}

const styles = stylex.create({
  description: {
    color: colors.mutedForeground,
    fontSize: text.smallSize,
    lineHeight: text.smallLine,
  },
  error: {
    color: colors.destructive,
    fontSize: text.smallSize,
    lineHeight: text.smallLine,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  label: {
    color: colors.foreground,
    fontSize: text.labelSize,
    fontWeight: 500,
    lineHeight: text.labelLine,
  },
});
