import { NewAccount } from "@/components/new-account";
import { Screen } from "@/components/screen";
import { useGoBack } from "@/lib/use-go-back";

export default function NewAccountScreen() {
  return (
    <Screen>
      <NewAccount onCreated={useGoBack()} />
    </Screen>
  );
}
