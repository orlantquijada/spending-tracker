import { Field as BaseField } from "@base-ui/react/field";
import * as stylex from "@stylexjs/stylex";
import { useHiddenText } from "@/shared/hide-amounts";
import { stack } from "@/styles/stack";
import { colors, text } from "@/styles/tokens.stylex";

export function Field({
  children,
  label,
  ...props
}: Omit<BaseField.Root.Props, "className" | "style"> & { label?: string }) {
  return (
    <BaseField.Root {...props} {...stylex.props(stack.small)}>
      {label ? (
        <BaseField.Label {...stylex.props(styles.label)}>
          {label}
        </BaseField.Label>
      ) : null}
      {children}
    </BaseField.Root>
  );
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

const styles = stylex.create({
  description: {
    color: colors.mutedForeground,
    fontSize: text.smallSize,
    lineHeight: text.smallLine,
  },
  label: {
    color: colors.foreground,
    fontSize: text.labelSize,
    fontWeight: 500,
    lineHeight: text.labelLine,
  },
});
